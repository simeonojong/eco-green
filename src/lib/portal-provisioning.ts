import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { getDb } from "./db";
import { ensureSeeded } from "./seed";
import { hasCloudDb, upsertCloudPortalUser } from "./neon-workflow";
import { normalizeWhatsAppPhone } from "./whatsapp";

export function generateTemporaryPassword(): string {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const digits = "23456789";
  let partA = "";
  let partB = "";
  for (let i = 0; i < 4; i++) {
    partA += letters[crypto.randomInt(0, letters.length)];
    partB += digits[crypto.randomInt(0, digits.length)];
  }
  return `Eco-${partA}-${partB}`;
}

export interface ProvisionedAccount {
  email: string;
  password: string | null;
  isNewAccount: boolean;
  customerId: number | null;
  loginUrl: string;
}

export async function provisionClientPortalAccount(input: {
  fullName: string;
  companyName?: string | null;
  email?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  location?: string | null;
  customerType?: string | null;
  resetPassword?: boolean;
}): Promise<ProvisionedAccount> {
  ensureSeeded();
  const db = getDb();
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://eco-green-iota.vercel.app").replace(/\/$/, "");
  const loginUrl = `${siteUrl}/login`;

  const phoneDigits = normalizeWhatsAppPhone(input.whatsapp || input.phone) || String(Date.now()).slice(-7);
  const resolvedEmail = (input.email || "").trim().toLowerCase() || `client-${phoneDigits}@portal.ecogreenliberia.com`;

  const generatedPassword = generateTemporaryPassword();
  const passwordHash = bcrypt.hashSync(generatedPassword, 10);

  let isNewAccount = false;

  // 1. Persist in Neon Postgres so login works reliably across all Vercel serverless instances
  if (hasCloudDb()) {
    const cloudRes = await upsertCloudPortalUser({
      email: resolvedEmail,
      passwordHash,
      fullName: input.fullName,
      companyName: input.companyName,
      phone: input.phone,
      whatsapp: input.whatsapp,
      address: input.location,
      resetPassword: Boolean(input.resetPassword),
    });
    if (cloudRes?.created) {
      isNewAccount = true;
    }
  }

  // 2. Sync into local SQLite users & customers tables
  const customerRole = db.prepare("SELECT id FROM roles WHERE slug = 'customer'").get() as { id: number } | undefined;
  const existingUser = db
    .prepare("SELECT id FROM users WHERE LOWER(email) = LOWER(?)")
    .get(resolvedEmail) as { id: number } | undefined;

  let userId: number | null = existingUser?.id ?? null;

  if (!existingUser && customerRole) {
    const uRes = db
      .prepare("INSERT INTO users (email, password_hash, full_name, phone, role_id) VALUES (?, ?, ?, ?, ?)")
      .run(resolvedEmail, passwordHash, input.fullName, input.phone || null, customerRole.id);
    userId = Number(uRes.lastInsertRowid);
    if (!hasCloudDb()) {
      isNewAccount = true;
    }
  } else if (existingUser && input.resetPassword) {
    db.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").run(
      passwordHash,
      existingUser.id
    );
  }

  let customerId: number | null = null;
  const existingCust = db
    .prepare("SELECT id FROM customers WHERE user_id = ? OR LOWER(email) = LOWER(?)")
    .get(userId ?? -1, resolvedEmail) as { id: number } | undefined;

  if (existingCust) {
    customerId = existingCust.id;
    if (userId) {
      db.prepare("UPDATE customers SET user_id = COALESCE(user_id, ?), updated_at = datetime('now') WHERE id = ?").run(
        userId,
        existingCust.id
      );
    }
  } else {
    const cRes = db
      .prepare(
        `INSERT INTO customers (user_id, full_name, company_name, customer_type, email, phone, whatsapp, address)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        userId,
        input.fullName,
        input.companyName || null,
        input.customerType || "Residential",
        resolvedEmail,
        input.phone || "",
        input.whatsapp || null,
        input.location || null
      );
    customerId = Number(cRes.lastInsertRowid);
  }

  return {
    email: resolvedEmail,
    password: isNewAccount || input.resetPassword ? generatedPassword : null,
    isNewAccount,
    customerId,
    loginUrl,
  };
}
