"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, ArrowRight, AlertCircle, ArrowLeft } from "lucide-react";
import { EcogreenLogo } from "@/components/brand/EcogreenLogo";
import { InstallAppButton } from "@/components/pwa/InstallAppButton";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [phone, setPhone] = useState("");
  const [customerType, setCustomerType] = useState("Corporate");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : { email, password, fullName, companyName, phone, customerType };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
      } else {
        if (data.user?.roleSlug === "customer") {
          router.push("/portal");
        } else {
          router.push("/admin");
        }
        router.refresh();
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full border border-[#CBD6CE] bg-white px-3.5 py-2.5 text-sm text-[#0D261C] focus:border-[#176B3A] focus:outline-none";

  return (
    <div className="min-h-screen bg-[#F7F9F7] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md space-y-5">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#176B3A] hover:text-[#0D261C]">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Website</span>
          </Link>
          <EcogreenLogo />
        </div>

        <div className="border border-[#DCE3DE] bg-white p-8 space-y-6">
          <div className="flex border border-[#DCE3DE] bg-[#F7F9F7] p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={`flex-1 py-2 text-xs font-semibold ${
                mode === "login" ? "bg-[#0D261C] text-white" : "text-[#425048]"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError("");
              }}
              className={`flex-1 py-2 text-xs font-semibold ${
                mode === "register" ? "bg-[#0D261C] text-white" : "text-[#425048]"
              }`}
            >
              Client Registration
            </button>
          </div>

          <div>
            <h1 className="font-heading text-2xl font-bold text-[#0D261C]">
              {mode === "login" ? "System Sign In" : "Create Client Account"}
            </h1>
            <p className="mt-1 text-xs text-[#68756D]">
              {mode === "login"
                ? "Sign in with your authorized staff or client credentials."
                : "Monitor jobs, retainer schedules, quotations, and payment balances."}
            </p>
          </div>

          {error && (
            <div className="flex items-center gap-2 border border-red-300 bg-red-50 p-3 text-xs text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">Full Name *</label>
                  <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className={inputClass} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider mb-1">Organization</label>
                    <input type="text" value={companyName} onChange={(e) => setCompanyName(e.target.value)} className={inputClass} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider mb-1">Account Type</label>
                    <select value={customerType} onChange={(e) => setCustomerType(e.target.value)} className={inputClass}>
                      <option>Residential</option>
                      <option>Commercial</option>
                      <option>Corporate</option>
                      <option>Institutional</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">Phone *</label>
                  <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1">Email Address *</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1">Password *</label>
              <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#176B3A] px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#0D261C] disabled:opacity-60 transition-colors"
            >
              <Lock className="h-4 w-4" />
              <span>{loading ? "Authenticating..." : mode === "login" ? "Sign In" : "Create Account"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        {/* Downloadable Mobile App (PWA) Card right on the Login Page */}
        <InstallAppButton />
      </div>
    </div>
  );
}
