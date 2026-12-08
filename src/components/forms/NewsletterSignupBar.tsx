"use client";

import React, { useState } from "react";
import { Mail, CheckCircle2, ArrowRight } from "lucide-react";

export function NewsletterSignupBar() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const r = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const d = await r.json();
      if (!r.ok) {
        setError(d.error || "Could not subscribe.");
      } else {
        setDone(true);
        setEmail("");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="border-b border-white/10 pb-8 mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#8FD16A] flex items-center gap-1.5">
          <Mail className="h-3.5 w-3.5" /> EcoGreen Sustainability Newsletter
        </p>
        <p className="mt-1 text-sm text-white/85">
          Get Monrovia collection updates, EPA compliance guides, and eco-sanitation news.
        </p>
      </div>
      {done ? (
        <div className="inline-flex items-center gap-2 bg-[#176B3A]/40 border border-[#8FD16A]/40 px-4 py-2.5 text-xs font-semibold text-[#8FD16A]">
          <CheckCircle2 className="h-4 w-4" /> Subscribed! Thank you for joining EcoGreen.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email address"
            className="bg-white/10 border border-white/25 px-3.5 py-2 text-xs text-white placeholder:text-white/55 focus:border-[#8FD16A] focus:outline-none sm:w-64"
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center justify-center gap-1.5 bg-[#65A844] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#176B3A] cursor-pointer disabled:opacity-60"
          >
            {busy ? "Joining..." : "Subscribe"}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          {error && <p className="text-[11px] text-red-300">{error}</p>}
        </form>
      )}
    </div>
  );
}
