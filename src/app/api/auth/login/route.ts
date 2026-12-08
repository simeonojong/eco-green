import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { createSessionToken, setSessionCookie, logAudit } from "@/lib/auth";
import { hasCloudDb, findCloudPortalUserByEmail } from "@/lib/neon-workflow";

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(6),
});

export async function POST(req: NextRequest) {
  try {
    ensureSeeded();
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please provide a valid email and password." }, { status: 400 });
    }

    const db = getDb();
    let user = db
      .prepare(
        `SELECT u.id, u.email, u.password_hash, u.full_name, u.is_active, r.id as role_id, r.slug as role_slug, r.name as role_name
         FROM users u
         JOIN roles r ON u.role_id = r.id
         WHERE LOWER(u.email) = LOWER(?)`
      )
      .get(parsed.data.email) as
      | {
          id: number;
          email: string;
          password_hash: string;
          full_name: string;
          is_active: number;
          role_id: number;
          role_slug: string;
          role_name: string;
        }
      | undefined;

    let validLocal = Boolean(user && user.is_active && bcrypt.compareSync(parsed.data.password, user.password_hash));

    // If not found or password changed in Neon Postgres (e.g. auto-generated client portal login across Vercel lambdas)
    if (!validLocal && hasCloudDb()) {
      const cloudUser = await findCloudPortalUserByEmail(parsed.data.email);
      if (cloudUser && cloudUser.is_active && bcrypt.compareSync(parsed.data.password, cloudUser.password_hash)) {
        const custRole = db.prepare("SELECT id, slug, name FROM roles WHERE slug = 'customer'").get() as
          | { id: number; slug: string; name: string }
          | undefined;
        if (custRole) {
          if (user) {
            db.prepare("UPDATE users SET password_hash = ?, full_name = ?, updated_at = datetime('now') WHERE id = ?").run(
              cloudUser.password_hash,
              cloudUser.full_name,
              user.id
            );
          } else {
            const ins = db
              .prepare("INSERT INTO users (email, password_hash, full_name, phone, role_id) VALUES (?, ?, ?, ?, ?)")
              .run(cloudUser.email, cloudUser.password_hash, cloudUser.full_name, cloudUser.phone || null, custRole.id);
            user = {
              id: Number(ins.lastInsertRowid),
              email: cloudUser.email,
              password_hash: cloudUser.password_hash,
              full_name: cloudUser.full_name,
              is_active: 1,
              role_id: custRole.id,
              role_slug: custRole.slug,
              role_name: custRole.name,
            };
          }

          // Ensure local customer row exists for portal views
          const existingCust = db
            .prepare("SELECT id FROM customers WHERE user_id = ? OR LOWER(email) = LOWER(?)")
            .get(user.id, cloudUser.email) as { id: number } | undefined;
          if (!existingCust) {
            db.prepare(
              `INSERT INTO customers (user_id, full_name, company_name, customer_type, email, phone, whatsapp, address)
               VALUES (?, ?, ?, 'Residential', ?, ?, ?, ?)`
            ).run(
              user.id,
              cloudUser.full_name,
              cloudUser.company_name || null,
              cloudUser.email,
              cloudUser.phone || "",
              cloudUser.whatsapp || null,
              cloudUser.address || null
            );
          }
          validLocal = true;
        }
      }
    }

    if (!user || !validLocal) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const perms = db
      .prepare(
        `SELECT p.code FROM permissions p
         JOIN role_permissions rp ON p.id = rp.permission_id
         WHERE rp.role_id = ?`
      )
      .all(user.role_id) as { code: string }[];

    const sessionUser = {
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      roleSlug: user.role_slug,
      roleName: user.role_name,
      permissions: perms.map((p) => p.code),
    };

    const token = await createSessionToken(sessionUser);
    await setSessionCookie(token);

    db.prepare("UPDATE users SET last_login_at = datetime('now') WHERE id = ?").run(user.id);
    logAudit({ user: sessionUser, action: "LOGIN", entityType: "user", entityId: user.id });

    return NextResponse.json({ user: sessionUser });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Authentication failed." }, { status: 500 });
  }
}
