import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { getDb } from "./db";
import { ensureSeeded } from "./seed";
import { hasCloudDb, findCloudPortalUserByEmail } from "./neon-workflow";

const COOKIE_NAME = "ecogreen_session";

function getSecret() {
  const secret = process.env.JWT_SECRET || "ecogreen-liberia-dev-secret-change-in-production-32chars";
  return new TextEncoder().encode(secret);
}

export interface SessionUser {
  id: number;
  email: string;
  fullName: string;
  phone?: string;
  avatarUrl?: string;
  roleSlug: string;
  roleName: string;
  permissions: string[];
}

export async function createSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    sub: String(user.id),
    email: user.email,
    fullName: user.fullName,
    roleSlug: user.roleSlug,
    roleName: user.roleName,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  ensureSeeded();
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getSecret());
    const userId = Number(payload.sub);
    if (!userId) return null;

    const db = getDb();
    let user = db
      .prepare(
        `SELECT u.id, u.email, u.full_name, u.phone, u.avatar_url, u.is_active, r.slug as role_slug, r.name as role_name, r.id as role_id
         FROM users u
         JOIN roles r ON u.role_id = r.id
         WHERE u.id = ?`
      )
      .get(userId) as
      | {
          id: number;
          email: string;
          full_name: string;
          phone: string | null;
          avatar_url: string | null;
          is_active: number;
          role_slug: string;
          role_name: string;
          role_id: number;
        }
      | undefined;

    // On Vercel serverless cold starts, /tmp SQLite resets — transparently re-hydrate cloud portal users from Neon Postgres
    const tokenEmail = typeof payload.email === "string" ? payload.email : "";
    if ((!user || (tokenEmail && user.email.toLowerCase() !== tokenEmail.toLowerCase())) && tokenEmail && hasCloudDb()) {
      const cloudUser = await findCloudPortalUserByEmail(tokenEmail);
      if (cloudUser && cloudUser.is_active) {
        const custRole = db.prepare("SELECT id, slug, name FROM roles WHERE slug = 'customer'").get() as
          | { id: number; slug: string; name: string }
          | undefined;
        if (custRole) {
          const byEmail = db
            .prepare("SELECT id FROM users WHERE LOWER(email) = LOWER(?)")
            .get(cloudUser.email) as { id: number } | undefined;
          let syncedId = byEmail?.id;
          if (!syncedId) {
            const ins = db
              .prepare("INSERT INTO users (email, password_hash, full_name, phone, role_id) VALUES (?, ?, ?, ?, ?)")
              .run(cloudUser.email, cloudUser.password_hash, cloudUser.full_name, cloudUser.phone || null, custRole.id);
            syncedId = Number(ins.lastInsertRowid);
          }
          user = {
            id: syncedId,
            email: cloudUser.email,
            full_name: cloudUser.full_name,
            phone: cloudUser.phone,
            avatar_url: "",
            is_active: 1,
            role_slug: custRole.slug,
            role_name: custRole.name,
            role_id: custRole.id,
          };
        }
      }
    }

    if (!user || !user.is_active) return null;

    const perms = db
      .prepare(
        `SELECT p.code FROM permissions p
         JOIN role_permissions rp ON p.id = rp.permission_id
         WHERE rp.role_id = ?`
      )
      .all(user.role_id) as { code: string }[];

    return {
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      phone: user.phone || "",
      avatarUrl: user.avatar_url || "",
      roleSlug: user.role_slug,
      roleName: user.role_name,
      permissions: perms.map((p) => p.code),
    };
  } catch {
    return null;
  }
}

export function hasPermission(user: SessionUser | null, permission: string): boolean {
  if (!user) return false;
  if (user.roleSlug === "super_admin") return true;
  return user.permissions.includes(permission);
}

export function isStaffRole(user: SessionUser | null): boolean {
  if (!user) return false;
  return user.roleSlug !== "customer";
}

export function logAudit(params: {
  user?: SessionUser | null;
  action: string;
  entityType: string;
  entityId?: string | number;
  details?: Record<string, unknown>;
  ipAddress?: string;
}) {
  const db = getDb();
  db.prepare(
    `INSERT INTO audit_logs (user_id, user_email, action, entity_type, entity_id, details_json, ip_address)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    params.user?.id ?? null,
    params.user?.email ?? "public",
    params.action,
    params.entityType,
    params.entityId !== undefined ? String(params.entityId) : null,
    JSON.stringify(params.details ?? {}),
    params.ipAddress ?? null
  );
}
