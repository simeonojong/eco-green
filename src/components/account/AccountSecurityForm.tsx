"use client";

import React, { useState } from "react";
import { CheckCircle2, AlertCircle, KeyRound, Camera, User } from "lucide-react";

interface AccountSecurityFormProps {
  initialName: string;
  initialEmail: string;
  initialPhone?: string;
  initialAvatar?: string;
  onUpdated?: (updated: { fullName: string; email: string; avatarUrl?: string }) => void;
}

export function AccountSecurityForm({
  initialName,
  initialEmail,
  initialPhone = "",
  initialAvatar = "",
  onUpdated,
}: AccountSecurityFormProps) {
  const [fullName, setFullName] = useState(initialName);
  const [newEmail, setNewEmail] = useState(initialEmail);
  const [phone, setPhone] = useState(initialPhone);
  const [avatarUrl, setAvatarUrl] = useState(initialAvatar);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setSuccess("");
    setUploadingAvatar(true);
    try {
      const fd = new FormData();
      fd.append("avatar", file);
      const res = await fetch("/api/auth/avatar", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not upload picture.");
      } else {
        setAvatarUrl(data.avatarUrl);
        setSuccess("Profile / company picture updated.");
        if (onUpdated) onUpdated({ fullName, email: newEmail, avatarUrl: data.avatarUrl });
      }
    } catch {
      setError("Network error while uploading picture.");
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (newPassword && newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/auth/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          newEmail,
          phone,
          currentPassword,
          newPassword: newPassword || "",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not update login details.");
      } else {
        setSuccess("Your account name and login details have been updated.");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        if (onUpdated && data.user) {
          onUpdated({ fullName: data.user.fullName, email: data.user.email, avatarUrl });
        }
      }
    } catch {
      setError("Network error while saving changes.");
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "w-full border border-[#CBD6CE] bg-white px-3.5 py-2.5 text-sm text-[#0D261C] focus:border-[#176B3A] focus:outline-none";

  return (
    <div className="max-w-2xl space-y-6">
      {/* Profile / Company Picture Upload */}
      <div className="border border-[#DCE3DE] bg-white p-6 flex flex-col sm:flex-row items-start sm:items-center gap-5">
        <div className="h-20 w-20 shrink-0 rounded-full border-2 border-[#176B3A] bg-[#F5F8F4] overflow-hidden flex items-center justify-center">
          {avatarUrl ? (
            <img src={avatarUrl} alt={fullName} className="h-full w-full object-cover" />
          ) : (
            <User className="h-8 w-8 text-[#176B3A]" />
          )}
        </div>
        <div className="space-y-2">
          <h3 className="font-heading text-sm font-bold text-[#0D261C]">
            Profile Picture or Company Logo
          </h3>
          <p className="text-xs text-[#68756D]">
            Upload your personal photo or company logo (JPG, PNG, WebP — max 1.5MB).
          </p>
          <label className="inline-flex cursor-pointer items-center gap-2 bg-[#0D261C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#176B3A] transition-colors">
            <Camera className="h-3.5 w-3.5" />
            <span>{uploadingAvatar ? "Uploading..." : "Upload Picture"}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleAvatarChange}
              disabled={uploadingAvatar}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Name, Email & Password Form */}
      <form onSubmit={handleSubmit} className="border border-[#DCE3DE] bg-white p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <KeyRound className="h-5 w-5 text-[#176B3A]" />
          <div>
            <h2 className="font-heading text-base font-bold text-[#0D261C]">
              Account Name &amp; Login Security
            </h2>
            <p className="text-xs text-[#68756D]">
              Edit your display name, phone, login email address, or password anytime.
            </p>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 border border-red-300 bg-red-50 p-3 text-xs text-red-800">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="flex items-center gap-2 border border-[#176B3A] bg-[#F5F8F4] p-3 text-xs text-[#0D261C]">
            <CheckCircle2 className="h-4 w-4 text-[#176B3A] shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#425048] mb-1">
              Account Name
            </label>
            <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#425048] mb-1">
              Phone Number
            </label>
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#425048] mb-1">
            Login Email Address
          </label>
          <input type="email" required value={newEmail} onChange={(e) => setNewEmail(e.target.value)} className={inputClass} />
        </div>

        <div className="border-t border-[#EBF0EC] pt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#425048] mb-1">
              Current Password * (required to confirm changes)
            </label>
            <input type="password" required minLength={6} value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className={inputClass} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#425048] mb-1">
                New Password (Optional, min 8 chars)
              </label>
              <input type="password" minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Leave blank to keep current" className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#425048] mb-1">
                Confirm New Password
              </label>
              <input type="password" minLength={8} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Repeat new password" className={inputClass} />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="bg-[#176B3A] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#0D261C] disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save Account & Login Changes"}
        </button>
      </form>
    </div>
  );
}
