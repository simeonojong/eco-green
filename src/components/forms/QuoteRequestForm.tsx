"use client";

import React, { useState } from "react";
import { CheckCircle2, Upload, ArrowRight, AlertCircle } from "lucide-react";

interface QuoteRequestFormProps {
  services: { id: number; name: string }[];
  defaultService?: string;
  defaultFrequency?: string;
  defaultPropertyType?: string;
  isCorporate?: boolean;
}

export function QuoteRequestForm({
  services,
  defaultService = "",
  defaultFrequency = "",
  defaultPropertyType = "",
  isCorporate = false,
}: QuoteRequestFormProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ referenceNumber: string; message: string } | null>(null);

  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [customerType, setCustomerType] = useState(isCorporate ? "Corporate" : "Residential");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [serviceName, setServiceName] = useState(defaultService || services[0]?.name || "");
  const [propertyType, setPropertyType] = useState(
    defaultPropertyType || (isCorporate ? "Commercial Building / Plaza" : "Residential Home")
  );
  const [propertyLocation, setPropertyLocation] = useState("");
  const [estimatedSize, setEstimatedSize] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [serviceFrequency, setServiceFrequency] = useState(
    defaultFrequency || (isCorporate ? "Long-term contract" : "One-time service")
  );
  const [preferredContactMethod, setPreferredContactMethod] = useState("WhatsApp");
  const [additionalRequirements, setAdditionalRequirements] = useState("");
  const [files, setFiles] = useState<FileList | null>(null);
  const [honeypot, setHoneypot] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const fd = new FormData();
      fd.append("fullName", fullName);
      fd.append("companyName", companyName);
      fd.append("customerType", customerType);
      fd.append("phone", phone);
      fd.append("email", email);
      fd.append("whatsapp", whatsapp);
      fd.append("serviceName", serviceName);
      const matched = services.find((s) => s.name === serviceName);
      if (matched) fd.append("serviceId", String(matched.id));
      fd.append("propertyType", propertyType);
      fd.append("propertyLocation", propertyLocation);
      fd.append("estimatedSize", estimatedSize);
      fd.append("preferredDate", preferredDate);
      fd.append("serviceFrequency", serviceFrequency);
      fd.append("preferredContactMethod", preferredContactMethod);
      fd.append("additionalRequirements", additionalRequirements);
      fd.append("isCorporateContract", String(isCorporate));
      fd.append("websiteHoneypot", honeypot);

      if (files) {
        Array.from(files).slice(0, 5).forEach((f) => fd.append("attachments", f));
      }

      const res = await fetch("/api/service-requests", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to submit your request. Please check your details.");
      } else {
        setResult({ referenceNumber: data.referenceNumber, message: data.message });
      }
    } catch {
      setError("Network error while submitting request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return (
      <div className="border border-[#176B3A] bg-[#F5F8F4] p-8 space-y-4">
        <div className="inline-flex h-11 w-11 items-center justify-center bg-[#176B3A] text-white">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h3 className="font-heading text-2xl font-bold text-[#103D2B]">
          Quotation Request Received
        </h3>
        <div className="inline-block border border-[#DDE5DF] bg-white px-4 py-2 text-sm font-mono font-bold text-[#176B3A]">
          Reference Number: {result.referenceNumber}
        </div>
        <p className="text-sm leading-relaxed text-[#202B25]">{result.message}</p>
        <div className="border border-[#DDE5DF] bg-white p-4 text-xs text-[#202B25] space-y-1.5">
          <p className="font-bold text-[#103D2B]">What happens next:</p>
          <p>1. Your request is now live in the EcoGreen Operations &amp; Approval Desk.</p>
          <p>2. Once a team officer approves your quotation, it will be sent to your Email and/or WhatsApp together with your auto-generated Client Portal login details.</p>
          <p>3. You can then sign in to accept the quote, confirm payment, and track your work stage by stage until completion.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setResult(null);
              setAdditionalRequirements("");
            }}
            className="inline-flex items-center gap-2 border border-[#176B3A] px-4 py-2 text-xs font-semibold text-[#176B3A] hover:bg-[#176B3A] hover:text-white"
          >
            Submit Another Request
          </button>
          <a
            href="/login"
            className="inline-flex items-center gap-2 bg-[#103D2B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#176B3A]"
          >
            Go to Client Portal Sign In
          </a>
        </div>
      </div>
    );
  }

  const inputClass =
    "w-full border border-[#CBD6CE] bg-white px-3.5 py-2.5 text-sm text-[#202B25] placeholder:text-[#68756D]/60 focus:border-[#176B3A] focus:outline-none";
  const labelClass = "block text-xs font-semibold uppercase tracking-wider text-[#202B25] mb-1.5";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Honeypot */}
      <input
        type="text"
        name="website"
        value={honeypot}
        onChange={(e) => setHoneypot(e.target.value)}
        className="hidden"
        tabIndex={-1}
        autoComplete="off"
      />

      {error && (
        <div className="flex items-start gap-2.5 border border-red-300 bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label className={labelClass}>Full Name *</label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Your full name"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Company / Organization</label>
          <input
            type="text"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Optional for residential clients"
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div>
          <label className={labelClass}>Customer Type *</label>
          <select value={customerType} onChange={(e) => setCustomerType(e.target.value)} className={inputClass}>
            <option>Residential</option>
            <option>Commercial</option>
            <option>Corporate</option>
            <option>Government / Ministry</option>
            <option>NGO / International Org</option>
            <option>Healthcare Facility</option>
            <option>Educational Institution</option>
            <option>Industrial / Construction</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Telephone Number *</label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+231 ..."
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>WhatsApp Number</label>
          <input
            type="tel"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="Optional WhatsApp number"
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label className={labelClass}>Email Address (for Quote &amp; Portal Login)</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@organization.com"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Preferred Contact Method *</label>
          <select
            value={preferredContactMethod}
            onChange={(e) => setPreferredContactMethod(e.target.value)}
            className={inputClass}
          >
            <option>Phone</option>
            <option>WhatsApp</option>
            <option>Email</option>
          </select>
        </div>
      </div>

      <div className="border-t border-[#DDE5DF] pt-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label className={labelClass}>Requested Service *</label>
          <select
            required
            value={serviceName}
            onChange={(e) => setServiceName(e.target.value)}
            className={inputClass}
          >
            {services.map((s) => (
              <option key={s.id} value={s.name}>
                {s.name}
              </option>
            ))}
            <option value="Corporate / Multi-Service Facility Contract">
              Corporate / Multi-Service Facility Contract
            </option>
            <option value="Building-Level Waste Collection Contract">
              Building-Level Waste Collection Contract
            </option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Service Frequency *</label>
          <select
            required
            value={serviceFrequency}
            onChange={(e) => setServiceFrequency(e.target.value)}
            className={inputClass}
          >
            <option>One-time service</option>
            <option>Daily</option>
            <option>Weekly</option>
            <option>Biweekly</option>
            <option>Monthly</option>
            <option>Long-term contract</option>
            <option>Customized arrangement</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div>
          <label className={labelClass}>Property Type *</label>
          <select value={propertyType} onChange={(e) => setPropertyType(e.target.value)} className={inputClass}>
            <option>Residential Home</option>
            <option>Apartment / Estate</option>
            <option>Corporate Office</option>
            <option>Commercial Building / Plaza</option>
            <option>Hospital / Clinic</option>
            <option>School / University</option>
            <option>Hotel / Restaurant</option>
            <option>Warehouse / Container Yard</option>
            <option>Construction Site</option>
            <option>Industrial Facility</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Estimated Property Size</label>
          <input
            type="text"
            value={estimatedSize}
            onChange={(e) => setEstimatedSize(e.target.value)}
            placeholder="e.g. 3-bedroom, 2 floors, 20 shops"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Preferred Start / Assessment Date</label>
          <input
            type="date"
            value={preferredDate}
            onChange={(e) => setPreferredDate(e.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className={labelClass}>Property Location (Monrovia / Liberia) *</label>
        <input
          type="text"
          required
          value={propertyLocation}
          onChange={(e) => setPropertyLocation(e.target.value)}
          placeholder="e.g. Sinkor, Congo Town, Central Monrovia, Paynesville..."
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass}>Additional Requirements &amp; Scope Details</label>
        <textarea
          rows={4}
          value={additionalRequirements}
          onChange={(e) => setAdditionalRequirements(e.target.value)}
          placeholder="Describe your cleaning, fumigation, waste volume, number of staff needed, or special compliance requirements..."
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass}>Supporting Photographs or Documents (Optional, max 5MB each)</label>
        <label className="flex cursor-pointer items-center gap-3 border border-dashed border-[#CBD6CE] bg-[#F5F8F4] px-4 py-3 text-xs text-[#68756D] hover:border-[#176B3A]">
          <Upload className="h-4 w-4 text-[#176B3A]" />
          <span>
            {files && files.length > 0
              ? `${files.length} file(s) selected`
              : "Upload site photos, floor plans, or RFP documents (JPG, PNG, PDF)"}
          </span>
          <input
            type="file"
            multiple
            accept=".jpg,.jpeg,.png,.pdf,.doc,.docx"
            onChange={(e) => setFiles(e.target.files)}
            className="hidden"
          />
        </label>
      </div>

      <div className="bg-[#F5F8F4] border border-[#DDE5DF] p-4 text-xs text-[#68756D]">
        Submitting this form creates an official service inquiry and reference number. Final
        pricing and appointment confirmation are issued after Ecogreen reviews your request or
        completes a site assessment.
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex w-full sm:w-auto items-center justify-center gap-2 bg-[#176B3A] px-8 py-3.5 text-sm font-semibold text-white hover:bg-[#103D2B] disabled:opacity-60 transition-colors"
      >
        <span>{submitting ? "Submitting Request..." : isCorporate ? "Submit Corporate Proposal Request" : "Submit Quotation Request"}</span>
        <ArrowRight className="h-4 w-4" />
      </button>
    </form>
  );
}
