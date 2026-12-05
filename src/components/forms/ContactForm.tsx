"use client";

import React, { useState } from "react";
import { CheckCircle2, AlertCircle, Send } from "lucide-react";

export function ContactForm() {
  const [inquiryType, setInquiryType] = useState<"General" | "Corporate">("General");
  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inquiryType,
          fullName,
          companyName,
          email,
          phone,
          subject,
          message,
          websiteHoneypot: honeypot,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send message.");
      } else {
        setSent(true);
        setFullName("");
        setCompanyName("");
        setEmail("");
        setPhone("");
        setSubject("");
        setMessage("");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    "w-full border border-[#CBD6CE] bg-white px-3.5 py-2.5 text-sm text-[#202B25] focus:border-[#176B3A] focus:outline-none";

  if (sent) {
    return (
      <div className="border border-[#176B3A] bg-[#F5F8F4] p-8 space-y-3">
        <CheckCircle2 className="h-8 w-8 text-[#176B3A]" />
        <h3 className="font-heading text-xl font-bold text-[#103D2B]">Message Sent Successfully</h3>
        <p className="text-sm text-[#68756D]">
          Thank you for contacting Ecogreen. A member of our team will respond during operating
          hours (Monday – Friday, 8:00 AM – 5:00 PM).
        </p>
        <button
          type="button"
          onClick={() => setSent(false)}
          className="text-xs font-semibold text-[#176B3A] underline"
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <input
        type="text"
        value={honeypot}
        onChange={(e) => setHoneypot(e.target.value)}
        className="hidden"
        tabIndex={-1}
        autoComplete="off"
      />

      <div className="flex border border-[#DDE5DF] bg-[#F5F8F4] p-1">
        {(["General", "Corporate"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setInquiryType(tab)}
            className={`flex-1 py-2 text-xs font-semibold transition-colors ${
              inquiryType === tab ? "bg-[#176B3A] text-white" : "text-[#202B25] hover:text-[#176B3A]"
            }`}
          >
            {tab === "General" ? "General Inquiry" : "Corporate Service Inquiry"}
          </button>
        ))}
      </div>

      {error && (
        <div className="flex items-center gap-2 border border-red-300 bg-red-50 p-3 text-xs text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider mb-1">Full Name *</label>
          <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
            {inquiryType === "Corporate" ? "Organization Name *" : "Organization (Optional)"}
          </label>
          <input
            type="text"
            required={inquiryType === "Corporate"}
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider mb-1">Phone Number *</label>
          <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider mb-1">Email Address</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider mb-1">Subject *</label>
        <input type="text" required value={subject} onChange={(e) => setSubject(e.target.value)} className={inputClass} />
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider mb-1">Message *</label>
        <textarea rows={5} required minLength={10} value={message} onChange={(e) => setMessage(e.target.value)} className={inputClass} />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex items-center gap-2 bg-[#176B3A] px-6 py-3 text-sm font-semibold text-white hover:bg-[#103D2B] disabled:opacity-60"
      >
        <Send className="h-4 w-4" />
        <span>{submitting ? "Sending..." : "Send Message"}</span>
      </button>
    </form>
  );
}
