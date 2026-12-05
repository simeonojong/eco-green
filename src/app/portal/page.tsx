"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FileText,
  Calendar,
  Building2,
  MessageSquare,
  LogOut,
  Download,
  CheckCircle2,
  XCircle,
  Plus,
} from "lucide-react";
import { EcogreenLogo } from "@/components/brand/EcogreenLogo";

interface PortalData {
  customer: Record<string, string | number | null>;
  properties: Record<string, string | number | null>[];
  requests: Record<string, string | number | null>[];
  quotations: Record<string, string | number | null>[];
  appointments: Record<string, string | number | null>[];
  feedback: Record<string, string | number | null>[];
}

export default function CustomerPortalPage() {
  const router = useRouter();
  const [data, setData] = useState<PortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"requests" | "quotations" | "properties" | "feedback">("requests");
  const [propForm, setPropForm] = useState({ propertyName: "", propertyType: "Corporate Office", location: "", estimatedSize: "" });
  const [fbForm, setFbForm] = useState({ feedbackType: "Feedback", rating: 5, subject: "", message: "" });
  const [notice, setNotice] = useState("");

  async function loadPortal() {
    const res = await fetch("/api/portal");
    if (res.status === 401) {
      router.push("/login");
      return;
    }
    if (res.ok) {
      setData(await res.json());
    }
    setLoading(false);
  }

  useEffect(() => {
    loadPortal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleQuoteDecision(id: number, status: "Accepted" | "Rejected") {
    const res = await fetch(`/api/quotations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setNotice(`Quotation marked as ${status}.`);
      loadPortal();
    }
  }

  async function handleAddProperty(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/portal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "add_property", ...propForm }),
    });
    if (res.ok) {
      setPropForm({ propertyName: "", propertyType: "Corporate Office", location: "", estimatedSize: "" });
      setNotice("Property added to your corporate account.");
      loadPortal();
    }
  }

  async function handleFeedback(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/portal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "submit_feedback", ...fbForm }),
    });
    if (res.ok) {
      setFbForm({ feedbackType: "Feedback", rating: 5, subject: "", message: "" });
      setNotice("Your message has been submitted to Ecogreen.");
      loadPortal();
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-[#F5F8F4] text-sm text-[#68756D]">Loading Client Portal...</div>;
  }

  if (!data) return null;

  return (
    <div className="min-h-screen bg-[#F5F8F4]">
      <header className="bg-[#103D2B] text-white">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/"><EcogreenLogo variant="light" /></Link>
            <span className="hidden sm:inline border-l border-white/20 pl-4 text-xs font-semibold uppercase tracking-wider text-[#8FD16A]">
              Client Portal
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="hidden sm:inline text-white/80">{String(data.customer.full_name)}</span>
            <Link href="/quote" className="bg-[#65A844] px-3.5 py-2 font-semibold text-white hover:bg-[#176B3A]">
              New Service Request
            </Link>
            <button onClick={handleLogout} className="inline-flex items-center gap-1 text-white/75 hover:text-white">
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        {notice && (
          <div className="border border-[#176B3A] bg-white px-4 py-3 text-xs font-medium text-[#103D2B] flex items-center justify-between">
            <span>{notice}</span>
            <button onClick={() => setNotice("")} className="text-[#68756D]">Dismiss</button>
          </div>
        )}

        {/* Portal Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-[#DDE5DF] pb-3">
          {[
            { id: "requests", label: `Service Requests (${data.requests.length})`, icon: Calendar },
            { id: "quotations", label: `Quotations (${data.quotations.length})`, icon: FileText },
            { id: "properties", label: `My Properties (${data.properties.length})`, icon: Building2 },
            { id: "feedback", label: "Feedback & Complaints", icon: MessageSquare },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id as typeof tab)}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold border ${
                  tab === t.id
                    ? "bg-[#176B3A] text-white border-[#176B3A]"
                    : "bg-white text-[#202B25] border-[#DDE5DF] hover:border-[#176B3A]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {tab === "requests" && (
          <div className="border border-[#DDE5DF] bg-white overflow-x-auto">
            {data.requests.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#68756D]">
                No service requests yet.{" "}
                <Link href="/quote" className="text-[#176B3A] font-semibold underline">
                  Request your first quotation
                </Link>
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F5F8F4] border-b border-[#DDE5DF] text-xs uppercase text-[#68756D]">
                  <tr>
                    <th className="p-3.5">Reference</th>
                    <th className="p-3.5">Service</th>
                    <th className="p-3.5">Location</th>
                    <th className="p-3.5">Frequency</th>
                    <th className="p-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3EF]">
                  {data.requests.map((r) => (
                    <tr key={String(r.id)}>
                      <td className="p-3.5 font-mono text-xs font-bold text-[#176B3A]">{String(r.reference_number)}</td>
                      <td className="p-3.5 font-medium">{String(r.service_name)}</td>
                      <td className="p-3.5 text-[#68756D]">{String(r.property_location)}</td>
                      <td className="p-3.5 text-[#68756D]">{String(r.service_frequency)}</td>
                      <td className="p-3.5">
                        <span className="inline-block bg-[#F5F8F4] border border-[#DDE5DF] px-2.5 py-0.5 text-xs font-semibold text-[#103D2B]">
                          {String(r.status)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {tab === "quotations" && (
          <div className="space-y-4">
            {data.quotations.length === 0 ? (
              <div className="border border-[#DDE5DF] bg-white p-10 text-center text-sm text-[#68756D]">
                No quotations have been issued to your account yet.
              </div>
            ) : (
              data.quotations.map((q) => {
                const lineItems = (q.items as unknown as Record<string, string | number>[]) || [];
                return (
                <div key={String(q.id)} className="border border-[#DDE5DF] bg-white p-6 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <p className="font-mono text-xs font-bold text-[#176B3A]">{String(q.quotation_number)}</p>
                      <h3 className="font-heading text-lg font-bold text-[#202B25]">{String(q.service_description)}</h3>
                      <p className="text-sm font-semibold text-[#103D2B] mt-1">
                        Total: {String(q.currency)} {Number(q.total_amount).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                        <span className="ml-3 text-xs font-normal text-[#68756D]">
                          Status: <strong>{String(q.status)}</strong> {q.approved_by ? `• Approved by ${q.approved_by}` : ""}
                        </span>
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`/api/quotations/${q.id}/pdf`}
                        className="inline-flex items-center gap-1.5 border border-[#DDE5DF] px-3.5 py-2 text-xs font-semibold text-[#202B25] hover:border-[#176B3A]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download PDF</span>
                      </a>
                      {q.status === "Sent" && (
                        <>
                          <button
                            onClick={() => handleQuoteDecision(Number(q.id), "Accepted")}
                            className="inline-flex items-center gap-1.5 bg-[#176B3A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#103D2B]"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Accept Quote</span>
                          </button>
                          <button
                            onClick={() => handleQuoteDecision(Number(q.id), "Rejected")}
                            className="inline-flex items-center gap-1.5 border border-red-300 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Decline</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {lineItems.length > 0 && (
                    <div className="border-t border-[#EEF3EF] pt-3">
                      <table className="w-full text-left text-xs">
                        <thead className="text-[#68756D] uppercase">
                          <tr>
                            <th className="py-1.5">Line Item</th>
                            <th className="py-1.5">Qty</th>
                            <th className="py-1.5 text-right">Amount</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F5F8F4]">
                          {lineItems.map((it, idx) => (
                            <tr key={idx}>
                              <td className="py-1.5 text-[#202B25]">{String(it.description)}</td>
                              <td className="py-1.5 text-[#68756D]">{String(it.quantity)} {String(it.unit)}</td>
                              <td className="py-1.5 text-right font-semibold text-[#103D2B]">
                                {String(q.currency)} {Number(it.line_total).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <p className="mt-2 text-[11px] text-[#68756D]">
                        Payment Terms: {String(q.payment_terms || "As agreed")} • Duration: {String(q.service_duration || "As agreed")}
                      </p>
                    </div>
                  )}
                </div>
                );
              })
            )}
          </div>
        )}

        {tab === "properties" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-3">
              {data.properties.length === 0 ? (
                <div className="border border-[#DDE5DF] bg-white p-8 text-sm text-[#68756D]">
                  No properties registered yet. Add one or more sites to manage multi-location services.
                </div>
              ) : (
                data.properties.map((p) => (
                  <div key={String(p.id)} className="border border-[#DDE5DF] bg-white p-5">
                    <h3 className="font-heading font-bold text-[#202B25]">{String(p.property_name)}</h3>
                    <p className="text-xs text-[#68756D] mt-1">
                      {String(p.property_type)} • {String(p.location)} {p.estimated_size ? `• ${p.estimated_size}` : ""}
                    </p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAddProperty} className="lg:col-span-5 border border-[#DDE5DF] bg-white p-6 space-y-4">
              <h3 className="font-heading text-base font-bold text-[#103D2B] flex items-center gap-2">
                <Plus className="h-4 w-4" /> Register a Property
              </h3>
              <input
                type="text"
                required
                placeholder="Property Name (e.g. Head Office — Sinkor)"
                value={propForm.propertyName}
                onChange={(e) => setPropForm({ ...propForm, propertyName: e.target.value })}
                className="w-full border border-[#CBD6CE] px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Location (Monrovia / Liberia)"
                value={propForm.location}
                onChange={(e) => setPropForm({ ...propForm, location: e.target.value })}
                className="w-full border border-[#CBD6CE] px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Estimated Size (e.g. 3 floors)"
                value={propForm.estimatedSize}
                onChange={(e) => setPropForm({ ...propForm, estimatedSize: e.target.value })}
                className="w-full border border-[#CBD6CE] px-3 py-2 text-sm"
              />
              <button type="submit" className="w-full bg-[#176B3A] py-2.5 text-xs font-semibold text-white">
                Add Property
              </button>
            </form>
          </div>
        )}

        {tab === "feedback" && (
          <div className="max-w-xl border border-[#DDE5DF] bg-white p-6 space-y-4">
            <h3 className="font-heading text-lg font-bold text-[#103D2B]">Submit Service Feedback or Complaint</h3>
            <form onSubmit={handleFeedback} className="space-y-4">
              <select
                value={fbForm.feedbackType}
                onChange={(e) => setFbForm({ ...fbForm, feedbackType: e.target.value })}
                className="w-full border border-[#CBD6CE] px-3 py-2 text-sm"
              >
                <option>Feedback</option>
                <option>Complaint</option>
                <option>Additional Service Request</option>
              </select>
              <input
                type="text"
                required
                placeholder="Subject"
                value={fbForm.subject}
                onChange={(e) => setFbForm({ ...fbForm, subject: e.target.value })}
                className="w-full border border-[#CBD6CE] px-3 py-2 text-sm"
              />
              <textarea
                rows={4}
                required
                placeholder="Share details with our operations team..."
                value={fbForm.message}
                onChange={(e) => setFbForm({ ...fbForm, message: e.target.value })}
                className="w-full border border-[#CBD6CE] px-3 py-2 text-sm"
              />
              <button type="submit" className="bg-[#176B3A] px-6 py-2.5 text-xs font-semibold text-white">
                Submit to Ecogreen
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
