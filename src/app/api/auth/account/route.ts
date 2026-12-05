import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser, createSessionToken, setSessionCookie, logAudit } from "@/lib/auth";

const accountSchema = z.object({
  fullName: z.string().min(2).max(120).optional(),
  phone: z.string().max(40).optional(),
  newEmail: z.string().email().optional(),
  currentPassword: z.string().min(6),
  newPassword: z.string().min(8).max(100).optional().or(z.literal("")),
});

export async function PATCH(req: NextRequest) {
  try {
    ensureSeeded();
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const parsed = accountSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter your current password and valid account details (new password min 8 chars)." },
        { status: 400 }
      );
    }

    const db = getDb();
    const row = db
      .prepare("SELECT id, email, password_hash, full_name, phone FROM users WHERE id = ?")
      .get(user.id) as
      | { id: number; email: string; password_hash: string; full_name: string; phone: string | null }
      | undefined;

    if (!row || !bcrypt.compareSync(parsed.data.currentPassword, row.password_hash)) {
      return NextResponse.json({ error: "Current password is incorrect." }, { status: 403 });
    }

    const nextEmail = (parsed.data.newEmail || row.email).trim();
    if (nextEmail.toLowerCase() !== row.email.toLowerCase()) {
      const taken = db
        .prepare("SELECT id FROM users WHERE LOWER(email) = LOWER(?) AND id != ?")
        .get(nextEmail, user.id);
      if (taken) {
        return NextResponse.json({ error: "That email address is already in use." }, { status: 409 });
      }
    }

    const nextName = (parsed.data.fullName || row.full_name).trim();
    const nextPhone = parsed.data.phone !== undefined ? parsed.data.phone.trim() : row.phone;
    const nextHash =
      parsed.data.newPassword && parsed.data.newPassword.length >= 8
        ? bcrypt.hashSync(parsed.data.newPassword, 10)
        : row.password_hash;

    db.prepare(
      "UPDATE users SET full_name = ?, email = ?, phone = ?, password_hash = ?, updated_at = datetime('now') WHERE id = ?"
    ).run(nextName, nextEmail, nextPhone, nextHash, user.id);

    // Keep linked customer record email/name/phone in sync
    db.prepare(
      "UPDATE customers SET full_name = ?, email = ?, phone = COALESCE(?, phone), updated_at = datetime('now') WHERE user_id = ?"
    ).run(nextName, nextEmail, nextPhone || null, user.id);

    const updatedSession = {
      ...user,
      fullName: nextName,
      email: nextEmail,
    };
    const token = await createSessionToken(updatedSession);
    await setSessionCookie(token);

    logAudit({
      user: updatedSession,
      action: "UPDATE_OWN_LOGIN_DETAILS",
      entityType: "user",
      entityId: user.id,
      details: { emailChanged: nextEmail !== row.email, passwordChanged: Boolean(parsed.data.newPassword) },
    });

    return NextResponse.json({ user: updatedSession, message: "Login details updated successfully." });
  } catch (err) {
    console.error("Account update error:", err);
    return NextResponse.json({ error: "Failed to update account details." }, { status: 500 });
  }
}
