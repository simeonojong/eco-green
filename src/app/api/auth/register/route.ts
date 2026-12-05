import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { createSessionToken, setSessionCookie, logAudit } from "@/lib/auth";

const registerSchema = z.object({
  fullName: z.string().min(2).max(120),
  companyName: z.string().max(150).optional(),
  customerType: z.enum(["Residential", "Commercial", "Corporate", "Institutional"]).default("Residential"),
  email: z.string().email(),
  phone: z.string().min(6).max(40),
  password: z.string().min(8).max(100),
});

export async function POST(req: NextRequest) {
  try {
    ensureSeeded();
    const db = getDb();
    const settings = db.prepare("SELECT customer_portal_enabled FROM company_settings WHERE id = 1").get() as {
      customer_portal_enabled: number;
    };
    if (!settings?.customer_portal_enabled) {
      return NextResponse.json({ error: "Customer portal registration is currently disabled." }, { status: 403 });
    }

    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please complete all required fields (password min 8 chars)." }, { status: 400 });
    }

    const existing = db.prepare("SELECT id FROM users WHERE LOWER(email) = LOWER(?)").get(parsed.data.email);
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }

    const customerRole = db.prepare("SELECT id, slug, name FROM roles WHERE slug = 'customer'").get() as {
      id: number;
      slug: string;
      name: string;
    };

    const hash = bcrypt.hashSync(parsed.data.password, 10);
    const result = db
      .prepare("INSERT INTO users (email, password_hash, full_name, phone, role_id) VALUES (?, ?, ?, ?, ?)")
      .run(parsed.data.email, hash, parsed.data.fullName, parsed.data.phone, customerRole.id);

    const userId = Number(result.lastInsertRowid);
    db.prepare(
      `INSERT INTO customers (user_id, full_name, company_name, customer_type, email, phone)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(
      userId,
      parsed.data.fullName,
      parsed.data.companyName || null,
      parsed.data.customerType,
      parsed.data.email,
      parsed.data.phone
    );

    const sessionUser = {
      id: userId,
      email: parsed.data.email,
      fullName: parsed.data.fullName,
      roleSlug: customerRole.slug,
      roleName: customerRole.name,
      permissions: ["portal.access"],
    };

    const token = await createSessionToken(sessionUser);
    await setSessionCookie(token);
    logAudit({ user: sessionUser, action: "CUSTOMER_REGISTER", entityType: "user", entityId: userId });

    return NextResponse.json({ user: sessionUser }, { status: 201 });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}
