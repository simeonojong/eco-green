import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser, hasPermission, logAudit } from "@/lib/auth";

export async function GET() {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "users.manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const db = getDb();
  // Ensure finance.manage permission exists on existing DBs
  db.prepare(
    "INSERT OR IGNORE INTO permissions (code, name, module) VALUES ('finance.manage', 'Manage Finance, Jobs & Payments', 'Finance')"
  ).run();

  const roles = db.prepare("SELECT * FROM roles ORDER BY id ASC").all() as Record<string, unknown>[];
  const permissions = db.prepare("SELECT * FROM permissions ORDER BY module ASC, id ASC").all();
  const rolePerms = db.prepare("SELECT role_id, permission_id FROM role_permissions").all() as {
    role_id: number;
    permission_id: number;
  }[];

  const map: Record<number, number[]> = {};
  for (const rp of rolePerms) {
    if (!map[rp.role_id]) map[rp.role_id] = [];
    map[rp.role_id].push(rp.permission_id);
  }

  return NextResponse.json({
    roles: roles.map((r) => ({ ...r, permissionIds: map[Number(r.id)] || [] })),
    permissions,
  });
}

export async function PATCH(req: NextRequest) {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "users.manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { roleId, permissionId, enabled } = await req.json();
  const db = getDb();

  const role = db.prepare("SELECT slug FROM roles WHERE id = ?").get(Number(roleId)) as
    | { slug: string }
    | undefined;
  if (!role) return NextResponse.json({ error: "Role not found" }, { status: 404 });
  if (role.slug === "super_admin") {
    return NextResponse.json({ error: "Super Administrator always retains all permissions." }, { status: 400 });
  }

  if (enabled) {
    db.prepare("INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)").run(
      Number(roleId),
      Number(permissionId)
    );
  } else {
    db.prepare("DELETE FROM role_permissions WHERE role_id = ? AND permission_id = ?").run(
      Number(roleId),
      Number(permissionId)
    );
  }

  logAudit({
    user,
    action: "UPDATE_ROLE_PERMISSION",
    entityType: "role",
    entityId: roleId,
    details: { permissionId, enabled },
  });

  return NextResponse.json({ ok: true });
}
