"use client";

import React, { useEffect, useState, useCallback } from "react";
import { UserPlus, Shield } from "lucide-react";

interface RoleItem {
  id: number;
  slug: string;
  name: string;
  description: string;
  permissionIds: number[];
}

interface PermItem {
  id: number;
  code: string;
  name: string;
  module: string;
}

export function UsersRolesPanel({ onToast }: { onToast: (msg: string) => void }) {
  const [users, setUsers] = useState<Record<string, string | number | null>[]>([]);
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [permissions, setPermissions] = useState<PermItem[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [newUser, setNewUser] = useState({
    full_name: "",
    email: "",
    phone: "",
    role_id: "",
    password: "",
  });

  const loadData = useCallback(async () => {
    const [uRes, rRes] = await Promise.all([
      fetch("/api/admin/resources?resource=users"),
      fetch("/api/admin/roles"),
    ]);
    if (uRes.ok) {
      const ud = await uRes.json();
      setUsers(ud.items || []);
    }
    if (rRes.ok) {
      const rd = await rRes.json();
      setRoles(rd.roles || []);
      setPermissions(rd.permissions || []);
      if (!selectedRoleId && rd.roles?.length > 1) {
        setSelectedRoleId(rd.roles[1].id);
      }
    }
  }, [selectedRoleId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/resources", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resource: "users", data: newUser }),
    });
    if (res.ok) {
      onToast("New user account created.");
      setNewUser({ full_name: "", email: "", phone: "", role_id: "", password: "" });
      loadData();
    } else {
      onToast("Could not create user (email may already exist).");
    }
  }

  async function updateUser(id: number, patch: Record<string, unknown>) {
    const res = await fetch("/api/admin/resources", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resource: "users", id, data: patch }),
    });
    if (res.ok) {
      onToast("User account updated.");
      loadData();
    }
  }

  async function togglePermission(roleId: number, permissionId: number, enabled: boolean) {
    const res = await fetch("/api/admin/roles", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roleId, permissionId, enabled }),
    });
    const d = await res.json();
    if (res.ok) {
      onToast("Role permissions updated.");
      loadData();
    } else {
      onToast(d.error || "Could not update permission.");
    }
  }

  const activeRole = roles.find((r) => r.id === selectedRoleId);

  return (
    <div className="space-y-8">
      {/* Create User + Users List */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <form onSubmit={handleCreateUser} className="xl:col-span-4 border border-[#DCE3DE] bg-white p-5 space-y-3">
          <h3 className="font-heading text-sm font-bold text-[#0D261C] flex items-center gap-1.5">
            <UserPlus className="h-4 w-4 text-[#176B3A]" /> Add Staff or Client User
          </h3>
          <input required placeholder="Full Name *" value={newUser.full_name} onChange={(e) => setNewUser({ ...newUser, full_name: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-xs" />
          <input type="email" required placeholder="Email Address *" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-xs" />
          <input placeholder="Phone Number" value={newUser.phone} onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-xs" />
          <select required value={newUser.role_id} onChange={(e) => setNewUser({ ...newUser, role_id: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-xs">
            <option value="">Assign Role *</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>
          <input type="password" required minLength={8} placeholder="Initial Password (min 8 chars) *" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-xs" />
          <button type="submit" className="w-full bg-[#176B3A] py-2.5 text-xs font-semibold text-white hover:bg-[#0D261C]">
            Create User
          </button>
        </form>

        <div className="xl:col-span-8 border border-[#DCE3DE] bg-white overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F7F9F7] border-b border-[#DCE3DE] uppercase text-[#68756D]">
              <tr>
                <th className="p-3">User</th>
                <th className="p-3">Role</th>
                <th className="p-3">Status</th>
                <th className="p-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF3EF]">
              {users.map((u) => (
                <tr key={String(u.id)}>
                  <td className="p-3">
                    <p className="font-bold text-[#0D261C]">{String(u.full_name)}</p>
                    <p className="text-[#68756D]">{String(u.email)}</p>
                  </td>
                  <td className="p-3">
                    <select
                      value={String(u.role_id)}
                      onChange={(e) => updateUser(Number(u.id), { role_id: Number(e.target.value) })}
                      className="border border-[#CBD6CE] bg-[#F7F9F7] px-2 py-1 text-xs font-medium"
                    >
                      {roles.map((r) => (
                        <option key={r.id} value={r.id}>{r.name}</option>
                      ))}
                    </select>
                  </td>
                  <td className="p-3">
                    <span className={`font-semibold ${u.is_active ? "text-[#176B3A]" : "text-red-600"}`}>
                      {u.is_active ? "Active" : "Disabled"}
                    </span>
                  </td>
                  <td className="p-3">
                    <button
                      type="button"
                      onClick={() => updateUser(Number(u.id), { is_active: !u.is_active })}
                      className="border border-[#DCE3DE] px-2.5 py-1 text-xs font-semibold hover:border-[#0D261C]"
                    >
                      {u.is_active ? "Disable" : "Enable"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Interactive Role Permissions Matrix */}
      <div className="border border-[#DCE3DE] bg-white p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-[#176B3A]" />
            <div>
              <h3 className="font-heading text-base font-bold text-[#0D261C]">
                Role Permissions Manager
              </h3>
              <p className="text-xs text-[#68756D]">
                Select any role to enable or revoke module permissions (enforced on backend APIs).
              </p>
            </div>
          </div>
          <select
            value={selectedRoleId || ""}
            onChange={(e) => setSelectedRoleId(Number(e.target.value))}
            className="border border-[#CBD6CE] bg-[#F7F9F7] px-3 py-2 text-xs font-semibold"
          >
            {roles.map((r) => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>
        </div>

        {activeRole && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {permissions.map((perm) => {
              const checked = activeRole.slug === "super_admin" || activeRole.permissionIds.includes(perm.id);
              return (
                <label
                  key={perm.id}
                  className={`flex items-start gap-2.5 border p-3 text-xs cursor-pointer ${
                    checked ? "border-[#176B3A] bg-[#F5F8F4]" : "border-[#DCE3DE] bg-white"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={activeRole.slug === "super_admin"}
                    onChange={(e) => togglePermission(activeRole.id, perm.id, e.target.checked)}
                    className="mt-0.5 accent-[#176B3A]"
                  />
                  <div>
                    <p className="font-semibold text-[#0D261C]">{perm.name}</p>
                    <p className="text-[11px] text-[#68756D]">{perm.module} • {perm.code}</p>
                  </div>
                </label>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
