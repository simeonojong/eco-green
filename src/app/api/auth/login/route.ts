import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { createSessionToken, setSessionCookie, logAudit } from "@/lib/auth";

const loginSchema = z.object({
  email: z.string().email(),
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
    const user = db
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

    if (!user || !user.is_active || !bcrypt.compareSync(parsed.data.password, user.password_hash)) {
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
