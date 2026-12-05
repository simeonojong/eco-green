"use client";

import React, { useState } from "react";
import { CheckCircle2, Upload, AlertCircle, Send } from "lucide-react";

interface JobOption {
  id: number;
  title: string;
}

export function CareerApplicationForm({ jobs }: { jobs: JobOption[] }) {
  const [selectedJobId, setSelectedJobId] = useState<string>(jobs[0] ? String(jobs[0].id) : "");
  const [positionTitle, setPositionTitle] = useState(
    jobs[0]?.title || "General Application — Cleaning & Field Operations"
  );
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [residentialLocation, setResidentialLocation] = useState("");
  const [workExperience, setWorkExperience] = useState("");
  const [availability, setAvailability] = useState("Immediate");
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [supportingDoc, setSupportingDoc] = useState<File | null>(null);
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const fd = new FormData();
      if (selectedJobId) fd.append("jobListingId", selectedJobId);
      fd.append("positionTitle", positionTitle);
      fd.append("fullName", fullName);
      fd.append("phone", phone);
      fd.append("email", email);
      fd.append("residentialLocation", residentialLocation);
      fd.append("workExperience", workExperience);
      fd.append("availability", availability);
      fd.append("websiteHoneypot", honeypot);
      if (cvFile) fd.append("cvFile", cvFile);
      if (supportingDoc) fd.append("supportingDoc", supportingDoc);

      const res = await fetch("/api/careers/apply", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to submit application.");
      } else {
        setSubmitted(true);
      }
    } catch {
      setError("Network error while submitting application.");
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    "w-full border border-[#CBD6CE] bg-white px-3.5 py-2.5 text-sm text-[#202B25] focus:border-[#176B3A] focus:outline-none";

  if (submitted) {
    return (
      <div className="border border-[#176B3A] bg-[#F5F8F4] p-8 space-y-3">
        <CheckCircle2 className="h-8 w-8 text-[#176B3A]" />
        <h3 className="font-heading text-xl font-bold text-[#103D2B]">Application Submitted</h3>
        <p className="text-sm text-[#68756D]">
          Thank you for applying to Ecogreen. Your application has been logged for review by our
          Recruitment team. Shortlisted candidates will be contacted directly.
        </p>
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
          <label className="block text-xs font-semibold uppercase tracking-wider mb-1">Position Applied For *</label>
          {jobs.length > 0 ? (
            <select
              value={selectedJobId}
              onChange={(e) => {
                setSelectedJobId(e.target.value);
                const found = jobs.find((j) => String(j.id) === e.target.value);
                setPositionTitle(found ? found.title : "General Talent Pool Application");
              }}
              className={inputClass}
            >
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title}
                </option>
              ))}
              <option value="">General Talent Pool Application</option>
            </select>
          ) : (
            <select
              value={positionTitle}
              onChange={(e) => setPositionTitle(e.target.value)}
              className={inputClass}
            >
              <option>Cleaning Personnel</option>
              <option>Janitorial Supervisor</option>
              <option>Facility Maintenance Staff</option>
              <option>Waste Collection Personnel</option>
              <option>Customer Service Officer</option>
              <option>Administrative Staff</option>
            </select>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider mb-1">Phone Number *</label>
          <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider mb-1">Email Address</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider mb-1">Availability *</label>
          <select value={availability} onChange={(e) => setAvailability(e.target.value)} className={inputClass}>
            <option>Immediate</option>
            <option>Within 2 weeks</option>
            <option>Within 1 month</option>
            <option>Part-time / Shift-based</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider mb-1">Residential Location *</label>
        <input
          type="text"
          required
          value={residentialLocation}
          onChange={(e) => setResidentialLocation(e.target.value)}
          placeholder="e.g. Congo Town, Sinkor, Paynesville, Bushrod Island"
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider mb-1">Work Experience Summary *</label>
        <textarea
          rows={4}
          required
          minLength={10}
          value={workExperience}
          onChange={(e) => setWorkExperience(e.target.value)}
          placeholder="Summarize relevant cleaning, supervision, waste collection, driving, or administrative experience..."
          className={inputClass}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="flex cursor-pointer items-center gap-2.5 border border-dashed border-[#CBD6CE] bg-[#F5F8F4] px-4 py-3 text-xs text-[#68756D] hover:border-[#176B3A]">
          <Upload className="h-4 w-4 text-[#176B3A] shrink-0" />
          <span className="truncate">{cvFile ? cvFile.name : "Upload CV / Resume (PDF/DOC, max 5MB)"}</span>
          <input type="file" accept=".pdf,.doc,.docx" onChange={(e) => setCvFile(e.target.files?.[0] || null)} className="hidden" />
        </label>

        <label className="flex cursor-pointer items-center gap-2.5 border border-dashed border-[#CBD6CE] bg-[#F5F8F4] px-4 py-3 text-xs text-[#68756D] hover:border-[#176B3A]">
          <Upload className="h-4 w-4 text-[#176B3A] shrink-0" />
          <span className="truncate">{supportingDoc ? supportingDoc.name : "Supporting Document (Optional)"}</span>
          <input type="file" accept=".pdf,.doc,.docx,.jpg,.png" onChange={(e) => setSupportingDoc(e.target.files?.[0] || null)} className="hidden" />
        </label>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex items-center gap-2 bg-[#176B3A] px-6 py-3 text-sm font-semibold text-white hover:bg-[#103D2B] disabled:opacity-60"
      >
        <Send className="h-4 w-4" />
        <span>{submitting ? "Submitting..." : "Submit Employment Application"}</span>
      </button>
    </form>
  );
}
