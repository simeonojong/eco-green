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
  Briefcase,
  DollarSign,
  KeyRound,
  AlertTriangle,
  MessageCircle,
  Printer,
  Activity,
} from "lucide-react";
import { EcogreenLogo } from "@/components/brand/EcogreenLogo";
import { AccountSecurityForm } from "@/components/account/AccountSecurityForm";
import { InstallAppButton } from "@/components/pwa/InstallAppButton";
import { ChatPanel } from "@/components/chat/ChatPanel";
import { StageProgressBar } from "@/components/workflow/StageProgressBar";

interface CloudRequestItem {
  id: number;
  reference_number: string;
  quotation_number: string | null;
  service_name: string;
  property_type: string;
  property_location: string;
  service_frequency: string;
  workflow_stage: string;
  status: string;
  assigned_team: string | null;
  assessment_date: string | null;
  scheduled_work_date: string | null;
  assessment_findings: string | null;
  ceo_price: number | null;
  ceo_currency: string;
  ceo_notes: string | null;
  client_decision: string | null;
  payment_status: string;
  amount_paid: number;
  work_progress: number;
  created_at: string;
}

interface CloudPaymentItem {
  id: number;
  receipt_number: string;
  request_id: number;
  amount: number;
  currency: string;
  payment_method: string;
  payment_date: string;
  reference_code: string | null;
  notes: string | null;
}

interface CloudHistoryItem {
  id: number;
  request_id: number;
  actor_name: string;
  actor_role: string;
  action: string;
  note: string | null;
  created_at: string;
}

interface PortalData {
  user: { email: string; fullName: string; phone?: string; avatarUrl?: string; roleName: string };
  customer: Record<string, string | number | null>;
  properties: Record<string, string | number | null>[];
  requests: Record<string, string | number | null>[];
  cloudRequests?: CloudRequestItem[];
  cloudPayments?: CloudPaymentItem[];
  cloudHistory?: CloudHistoryItem[];
  quotations: Record<string, unknown>[];
  appointments: Record<string, string | number | null>[];
  feedback: Record<string, string | number | null>[];
  jobs: Record<string, string | number | boolean | null>[];
  payments: Record<string, string | number | null>[];
  lifecycleEvents: Record<string, string | number | null>[];
  financialSummary: {
    totalBilled: number;
    totalPaid: number;
    totalBalance: number;
    overdueAmount: number;
  };
}

export default function CustomerPortalPage() {
  const router = useRouter();
  const [data, setData] = useState<PortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<
    "live" | "jobs" | "billing" | "chat" | "tracker" | "quotations" | "requests" | "properties" | "feedback" | "security"
  >("live");
  const [busyReqId, setBusyReqId] = useState<number | null>(null);
  const [jobCategoryFilter, setJobCategoryFilter] = useState<"all" | "todo" | "retainer" | "done">("all");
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

  async function handleCloudQuoteDecision(requestId: number, accept: boolean) {
    setBusyReqId(requestId);
    try {
      const res = await fetch("/api/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: accept ? "accept_cloud_quote" : "decline_cloud_quote",
          requestId,
        }),
      });
      if (res.ok) {
        setNotice(
          accept
            ? "Quotation accepted! EcoGreen has been notified to confirm payment and schedule your service."
            : "Quotation declined."
        );
        await loadPortal();
      }
    } finally {
      setBusyReqId(null);
    }
  }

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
      setNotice("Property added to your account.");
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
    return <div className="min-h-screen flex items-center justify-center bg-[#F7F9F7] text-sm text-[#68756D]">Loading Client Portal...</div>;
  }

  if (!data) return null;

  const fmt = (n: number) => `$${Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}`;
  const jobs = data.jobs || [];
  const filteredJobs = jobs.filter((j) => {
    if (jobCategoryFilter === "todo") return j.status === "Work To Be Done" || j.status === "In Progress";
    if (jobCategoryFilter === "retainer") return j.status === "Retainer Active" || j.job_category === "Retainer";
    if (jobCategoryFilter === "done") return j.status === "Work Done";
    return true;
  });

  return (
    <div className="min-h-screen bg-[#F7F9F7]">
      <header className="sticky top-0 z-40 bg-[#0D261C] text-white shadow-xs">
        <div className="mx-auto max-w-7xl px-4 py-3 sm:py-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-3">
            <Link href="/"><EcogreenLogo variant="light" /></Link>
            <span className="hidden sm:inline border-l border-white/20 pl-3 text-xs font-semibold uppercase tracking-wider text-[#8FD16A]">
              Client Portal
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs">
            <div className="hidden md:flex items-center gap-2">
              {data.user.avatarUrl ? (
                <img src={data.user.avatarUrl} alt={data.user.fullName} className="h-7 w-7 rounded-full object-cover border border-white/30" />
              ) : (
                <span className="h-7 w-7 rounded-full bg-[#176B3A] flex items-center justify-center font-bold text-white text-[11px]">
                  {(data.user.fullName || "C").charAt(0).toUpperCase()}
                </span>
              )}
              <span className="text-white/85 font-medium">{data.user.fullName}</span>
            </div>
            <InstallAppButton compact />
            <a
              href="/api/reports/pdf?type=customer_ledger"
              className="inline-flex items-center gap-1.5 border border-white/25 px-2.5 sm:px-3 py-1.5 font-semibold text-white hover:bg-white/10"
            >
              <Printer className="h-3.5 w-3.5 text-[#8FD16A]" />
              <span className="hidden sm:inline">Print Ledger PDF</span>
              <span className="sm:hidden">Ledger</span>
            </a>
            <Link href="/quote" className="bg-[#65A844] px-3 py-1.5 sm:px-3.5 sm:py-2 font-semibold text-white hover:bg-[#176B3A]">
              <span className="hidden sm:inline">Request New Service</span>
              <span className="sm:hidden">+ Service</span>
            </Link>
            <button onClick={handleLogout} className="inline-flex items-center gap-1 text-white/75 hover:text-white px-1">
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-5 sm:py-8 sm:px-6 lg:px-8 space-y-5 sm:space-y-6">
        {notice && (
          <div className="border border-[#176B3A] bg-white px-4 py-3 text-xs font-medium text-[#0D261C] flex items-center justify-between gap-2">
            <span>{notice}</span>
            <button onClick={() => setNotice("")} className="text-[#68756D] shrink-0">Dismiss</button>
          </div>
        )}

        {/* Top Account Financial Overview Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="border border-[#DCE3DE] bg-white p-3.5 sm:p-5">
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#68756D]">Total Billed</p>
            <p className="mt-1 sm:mt-1.5 font-heading text-lg sm:text-2xl font-extrabold text-[#0D261C] truncate">{fmt(data.financialSummary.totalBilled)}</p>
          </div>
          <div className="border border-[#DCE3DE] bg-white p-3.5 sm:p-5">
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#176B3A]">Payments Made</p>
            <p className="mt-1 sm:mt-1.5 font-heading text-lg sm:text-2xl font-extrabold text-[#176B3A] truncate">{fmt(data.financialSummary.totalPaid)}</p>
          </div>
          <div className="border border-[#DCE3DE] bg-white p-3.5 sm:p-5">
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#68756D]">Balance Left</p>
            <p className="mt-1 sm:mt-1.5 font-heading text-lg sm:text-2xl font-extrabold text-[#0D261C] truncate">{fmt(data.financialSummary.totalBalance)}</p>
          </div>
          <div className={`border p-3.5 sm:p-5 ${data.financialSummary.overdueAmount > 0 ? "border-red-200 bg-red-50/70" : "border-[#DCE3DE] bg-white"}`}>
            <p className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-wider flex items-center gap-1 ${data.financialSummary.overdueAmount > 0 ? "text-red-700" : "text-[#68756D]"}`}>
              {data.financialSummary.overdueAmount > 0 && <AlertTriangle className="h-3.5 w-3.5 shrink-0" />}
              Due / Overdue
            </p>
            <p className={`mt-1 sm:mt-1.5 font-heading text-lg sm:text-2xl font-extrabold truncate ${data.financialSummary.overdueAmount > 0 ? "text-red-700" : "text-[#0D261C]"}`}>
              {fmt(data.financialSummary.overdueAmount)}
            </p>
          </div>
        </div>

        {/* Portal Navigation Tabs (Horizontal Scrollable on Phone) */}
        <div className="flex flex-nowrap sm:flex-wrap overflow-x-auto no-scrollbar gap-2 border-b border-[#DCE3DE] pb-3 -mx-4 px-4 sm:mx-0 sm:px-0">
          {[
            { id: "live", label: `Live Quote & Work Tracker (${(data.cloudRequests || []).length})`, icon: Activity },
            { id: "jobs", label: `Jobs & Retainers (${jobs.length})`, icon: Briefcase },
            { id: "billing", label: `Payments & Ledger (${data.payments.length + (data.cloudPayments || []).length})`, icon: DollarSign },
            { id: "chat", label: "Direct Chat with Admin", icon: MessageCircle },
            { id: "quotations", label: `Quotations (${data.quotations.length})`, icon: FileText },
            { id: "requests", label: `Requests (${data.requests.length})`, icon: Calendar },
            { id: "properties", label: `Properties (${data.properties.length})`, icon: Building2 },
            { id: "feedback", label: "Complaints & Feedback", icon: MessageSquare },
            { id: "security", label: "Profile & Security", icon: KeyRound },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id as typeof tab)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border whitespace-nowrap shrink-0 ${
                  tab === t.id
                    ? "bg-[#0D261C] text-white border-[#0D261C]"
                    : "bg-white text-[#25312B] border-[#DCE3DE] hover:border-[#176B3A]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB: LIVE QUOTE, PAYMENT & WORK TRACKER */}
        {tab === "live" && (
          <div className="space-y-5">
            {(data.cloudRequests || []).length === 0 ? (
              <div className="border border-[#DCE3DE] bg-white p-10 text-center space-y-3">
                <p className="text-sm text-[#68756D]">
                  No active quotation or work tracking records yet.
                </p>
                <Link
                  href="/quote"
                  className="inline-flex items-center gap-2 bg-[#176B3A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0D261C]"
                >
                  Request a New Quote
                </Link>
              </div>
            ) : (
              (data.cloudRequests || []).map((r) => {
                const reqPayments = (data.cloudPayments || []).filter((p) => p.request_id === r.id);
                const reqTimeline = (data.cloudHistory || []).filter((h) => h.request_id === r.id);
                const balance = Math.max(0, Number(r.ceo_price || 0) - Number(r.amount_paid || 0));

                return (
                  <div key={r.id} className="border border-[#DCE3DE] bg-white p-5 sm:p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-[#EEF3EF] pb-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#176B3A]">{r.reference_number}</span>
                          {r.quotation_number && (
                            <span className="font-mono text-[10px] font-bold px-2 py-0.5 bg-emerald-50 border border-emerald-300 text-emerald-900">
                              {r.quotation_number}
                            </span>
                          )}
                          <span className="text-[10px] font-bold px-2 py-0.5 bg-[#0D261C] text-[#8FD16A]">
                            {r.workflow_stage}
                          </span>
                        </div>
                        <h3 className="mt-1.5 font-heading text-lg font-bold text-[#0D261C]">
                          {r.service_name}
                        </h3>
                        <p className="text-xs text-[#68756D]">
                          {r.property_type} • {r.property_location} • {r.service_frequency}
                        </p>
                      </div>

                      {r.ceo_price !== null && r.client_decision === "Pending" && (
                        <div className="flex flex-wrap gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={busyReqId === r.id}
                            onClick={() => handleCloudQuoteDecision(r.id, true)}
                            className="inline-flex items-center gap-1.5 bg-[#176B3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D261C] disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Accept Quotation
                          </button>
                          <button
                            type="button"
                            disabled={busyReqId === r.id}
                            onClick={() => handleCloudQuoteDecision(r.id, false)}
                            className="inline-flex items-center gap-1.5 border border-red-300 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Decline
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Visual 8-Stage Progress Bar */}
                    <StageProgressBar
                      workflowStage={r.workflow_stage}
                      clientDecision={r.client_decision}
                      paymentStatus={r.payment_status}
                      workProgress={r.work_progress}
                    />

                    {/* Quote, Payment & Work Details Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                      <div className="border border-[#DDE5DF] bg-[#F7F9F7] p-3.5">
                        <p className="text-[10px] font-bold uppercase text-[#68756D]">Official Quotation</p>
                        {r.ceo_price !== null ? (
                          <>
                            <p className="mt-1 text-lg font-extrabold text-[#176B3A]">
                              {r.ceo_currency} {Number(r.ceo_price).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                            </p>
                            {r.ceo_notes && <p className="mt-1 text-[11px] text-[#526058]">{r.ceo_notes}</p>}
                          </>
                        ) : (
                          <p className="mt-1 text-xs text-[#68756D]">Under review by EcoGreen team</p>
                        )}
                      </div>

                      <div className="border border-[#DDE5DF] bg-[#F7F9F7] p-3.5">
                        <p className="text-[10px] font-bold uppercase text-[#68756D]">Payment Status</p>
                        <p className="mt-1 text-lg font-extrabold text-[#0D261C]">{r.payment_status || "Unpaid"}</p>
                        {r.ceo_price !== null && (
                          <p className="mt-1 text-[11px] text-[#526058]">
                            Paid: {r.ceo_currency} {Number(r.amount_paid || 0).toFixed(2)} • Balance: {r.ceo_currency} {balance.toFixed(2)}
                          </p>
                        )}
                      </div>

                      <div className="border border-[#DDE5DF] bg-[#F7F9F7] p-3.5">
                        <p className="text-[10px] font-bold uppercase text-[#68756D]">Field Execution &amp; Crew</p>
                        <p className="mt-1 font-bold text-[#0D261C]">
                          {r.assigned_team || "Assigning Operations Team"}
                        </p>
                        <p className="mt-1 text-[11px] text-[#526058]">
                          {r.scheduled_work_date ? `Scheduled: ${r.scheduled_work_date}` : "Schedule pending confirmation"}
                        </p>
                        {r.assessment_findings && (
                          <p className="mt-1.5 text-[11px] text-[#103D2B] bg-white border border-[#DDE5DF] p-2">
                            <strong>Latest Field Note:</strong> {r.assessment_findings}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Payment Receipts for this Request */}
                    {reqPayments.length > 0 && (
                      <div className="border border-emerald-200 bg-emerald-50/50 p-3.5 text-xs space-y-1.5">
                        <p className="text-[10px] font-bold uppercase text-emerald-900">Confirmed Payment Receipts</p>
                        {reqPayments.map((p) => (
                          <div key={p.id} className="flex flex-wrap justify-between gap-2 text-[#103D2B]">
                            <span>
                              <strong className="font-mono text-[#176B3A]">{p.receipt_number}</strong> • {p.payment_method} ({p.payment_date})
                              {p.reference_code ? ` • Ref: ${p.reference_code}` : ""}
                            </span>
                            <span className="flex items-center gap-2">
                              <span className="font-bold text-[#176B3A]">
                                {p.currency} {Number(p.amount).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                              </span>
                              <a
                                href={`/api/reports/pdf?type=receipt&paymentId=${p.id}`}
                                className="inline-flex items-center gap-1 border border-[#103D2B] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#103D2B] hover:bg-[#103D2B] hover:text-white"
                              >
                                <Printer className="h-3 w-3" /> Receipt PDF
                              </a>
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Chronological Stage-by-Stage Timeline */}
                    {reqTimeline.length > 0 && (
                      <div className="border-t border-[#EEF3EF] pt-3 space-y-2">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#68756D]">
                          Stage-by-Stage Follow-Up &amp; Activity History
                        </p>
                        <ol className="space-y-2 border-l-2 border-[#176B3A]/30 pl-4 text-xs">
                          {reqTimeline.map((ev) => (
                            <li key={ev.id}>
                              <p className="font-bold text-[#0D261C]">{ev.action}</p>
                              {ev.note && <p className="text-[#526058]">{ev.note}</p>}
                              <p className="text-[10px] text-[#68756D]">
                                {ev.actor_name} ({ev.actor_role}) • {String(ev.created_at).slice(0, 16).replace("T", " ")}
                              </p>
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB: JOBS & RETAINERS */}
        {tab === "jobs" && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {[
                { id: "all", label: "All Jobs" },
                { id: "todo", label: "Work To Be Done" },
                { id: "retainer", label: "Retainer Jobs" },
                { id: "done", label: "Work Done / Previous Jobs" },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setJobCategoryFilter(f.id as typeof jobCategoryFilter)}
                  className={`px-3 py-1.5 text-xs font-semibold border ${
                    jobCategoryFilter === f.id ? "bg-[#176B3A] text-white border-[#176B3A]" : "bg-white border-[#DCE3DE] text-[#425048]"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {filteredJobs.length === 0 ? (
              <div className="border border-[#DCE3DE] bg-white p-10 text-center text-sm text-[#68756D]">
                No jobs recorded in this view yet. Once Ecogreen schedules or completes work for your account, you can monitor every job live here.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredJobs.map((j) => (
                  <div key={String(j.id)} className="border border-[#DCE3DE] bg-white p-5 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-mono text-xs font-bold text-[#176B3A]">
                          {String(j.job_number)} • {String(j.job_category)}
                        </p>
                        <h3 className="font-heading text-base font-bold text-[#0D261C] mt-0.5">{String(j.title)}</h3>
                        <p className="text-xs text-[#68756D]">{String(j.location)}</p>
                      </div>
                      <span
                        className={`px-2.5 py-1 text-[11px] font-bold shrink-0 ${
                          j.status === "Work Done"
                            ? "bg-[#176B3A] text-white"
                            : j.status === "Retainer Active"
                              ? "bg-[#0D261C] text-[#8FD16A]"
                              : "bg-[#F5F8F4] text-[#0D261C] border border-[#DCE3DE]"
                        }`}
                      >
                        {String(j.status)}
                      </span>
                    </div>

                    {j.supervisor_notes && (
                      <p className="text-xs text-[#425048] bg-[#F7F9F7] p-2.5 border border-[#EBF0EC]">
                        {String(j.supervisor_notes)}
                      </p>
                    )}

                    <div className="border-t border-[#EEF3EF] pt-3 grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <p className="text-[10px] uppercase text-[#68756D]">Billed</p>
                        <p className="font-bold text-[#0D261C]">{String(j.currency)} {Number(j.contract_amount).toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase text-[#68756D]">Paid</p>
                        <p className="font-bold text-[#176B3A]">{String(j.currency)} {Number(j.amount_paid).toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase text-[#68756D]">Balance</p>
                        <p className={`font-bold ${j.is_overdue ? "text-red-600" : "text-[#0D261C]"}`}>
                          {String(j.currency)} {Number(j.balance_due).toFixed(2)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap justify-between text-[11px] text-[#68756D]">
                      <span>{j.scheduled_date ? `Scheduled: ${j.scheduled_date}` : ""}</span>
                      <span className={j.is_overdue ? "text-red-600 font-bold" : ""}>
                        {j.due_date ? `Due: ${j.due_date}${j.is_overdue ? " (OVERDUE)" : ""}` : ""}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB: BILLING & PAYMENTS */}
        {tab === "billing" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#68756D]">
                Complete official record of payments applied toward your Ecogreen jobs and retainer contracts.
              </p>
              <a
                href="/api/reports/pdf?type=customer_ledger"
                className="inline-flex items-center gap-1.5 bg-[#0D261C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#176B3A]"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print Full Payment Ledger (PDF)</span>
              </a>
            </div>
            <div className="border border-[#DCE3DE] bg-white overflow-x-auto">
              {data.payments.length === 0 && (data.cloudPayments || []).length === 0 ? (
                <div className="p-10 text-center text-sm text-[#68756D]">
                  No payments have been recorded on your account yet.
                </div>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F7F9F7] border-b border-[#DCE3DE] uppercase text-[#68756D]">
                    <tr>
                      <th className="p-3.5">Receipt #</th>
                      <th className="p-3.5">Applied To Job / Request</th>
                      <th className="p-3.5">Method &amp; Date</th>
                      <th className="p-3.5 text-right">Amount Paid</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF3EF]">
                    {(data.cloudPayments || []).map((p) => (
                      <tr key={`cp-${p.id}`}>
                        <td className="p-3.5 font-mono font-bold text-[#176B3A]">{p.receipt_number}</td>
                        <td className="p-3.5 font-medium text-[#0D261C]">
                          Request #{p.request_id}{p.reference_code ? ` (Ref: ${p.reference_code})` : ""}
                        </td>
                        <td className="p-3.5 text-[#68756D]">
                          {p.payment_method} • {p.payment_date}
                        </td>
                        <td className="p-3.5 text-right font-bold text-[#176B3A]">
                          {p.currency} {Number(p.amount).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    ))}
                    {data.payments.map((p) => (
                      <tr key={String(p.id)}>
                        <td className="p-3.5 font-mono font-bold text-[#176B3A]">{String(p.receipt_number)}</td>
                        <td className="p-3.5 font-medium text-[#0D261C]">
                          {p.job_number ? `${p.job_number} — ${p.job_title}` : "Account Payment"}
                        </td>
                        <td className="p-3.5 text-[#68756D]">
                          {String(p.payment_method)} • {String(p.payment_date)}
                        </td>
                        <td className="p-3.5 text-right font-bold text-[#176B3A]">
                          {String(p.currency)} {Number(p.amount).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* TAB: DIRECT PRIVATE CHAT WITH ADMIN */}
        {tab === "chat" && <ChatPanel mode="customer" />}

        {/* TAB: END-TO-END ACTIVITY TRACKER */}
        {tab === "tracker" && (
          <div className="border border-[#DCE3DE] bg-white p-6 space-y-4">
            <h3 className="font-heading text-base font-bold text-[#0D261C]">
              End-to-End Account &amp; Job Lifecycle Tracker
            </h3>
            {(data.lifecycleEvents || []).length === 0 ? (
              <p className="text-xs text-[#68756D]">
                Every action on your account (Created &rarr; Assigned &rarr; Quoted &rarr; Executed &rarr; Payments &rarr; Complaints) will appear here in chronological order.
              </p>
            ) : (
              <ol className="space-y-4 border-l-2 border-[#176B3A]/30 pl-5">
                {(data.lifecycleEvents || []).map((ev) => (
                  <li key={String(ev.id)} className="relative">
                    <span className="inline-block bg-[#F5F8F4] border border-[#DCE3DE] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#176B3A]">
                      {String(ev.stage)}
                    </span>
                    <p className="mt-1 font-heading text-sm font-bold text-[#0D261C]">{String(ev.title)}</p>
                    {ev.details && <p className="text-xs text-[#526058] mt-0.5">{String(ev.details)}</p>}
                    <p className="text-[11px] text-[#68756D] mt-1">
                      By {String(ev.actor_name)} • {String(ev.created_at)}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}

        {/* TAB: QUOTATIONS */}
        {tab === "quotations" && (
          <div className="space-y-4">
            {data.quotations.length === 0 ? (
              <div className="border border-[#DCE3DE] bg-white p-10 text-center text-sm text-[#68756D]">
                No quotations have been issued to your account yet.
              </div>
            ) : (
              data.quotations.map((q) => {
                const lineItems = (q.items as Record<string, string | number>[]) || [];
                return (
                  <div key={String(q.id)} className="border border-[#DCE3DE] bg-white p-6 space-y-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <p className="font-mono text-xs font-bold text-[#176B3A]">{String(q.quotation_number)}</p>
                        <h3 className="font-heading text-lg font-bold text-[#0D261C]">{String(q.service_description)}</h3>
                        <p className="text-sm font-semibold text-[#0D261C] mt-1">
                          Total: {String(q.currency)} {Number(q.total_amount).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                          <span className="ml-3 text-xs font-normal text-[#68756D]">
                            Status: <strong>{String(q.status)}</strong> {q.approved_by ? `• Approved by ${q.approved_by}` : ""}
                          </span>
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={`/api/quotations/${q.id}/pdf`}
                          className="inline-flex items-center gap-1.5 border border-[#DCE3DE] px-3.5 py-2 text-xs font-semibold text-[#0D261C] hover:border-[#176B3A]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Download PDF</span>
                        </a>
                        {q.status === "Sent" && (
                          <>
                            <button
                              onClick={() => handleQuoteDecision(Number(q.id), "Accepted")}
                              className="inline-flex items-center gap-1.5 bg-[#176B3A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0D261C]"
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
                                <td className="py-1.5 text-[#0D261C]">{String(it.description)}</td>
                                <td className="py-1.5 text-[#68756D]">{String(it.quantity)} {String(it.unit)}</td>
                                <td className="py-1.5 text-right font-semibold text-[#0D261C]">
                                  {String(q.currency)} {Number(it.line_total).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB: SERVICE REQUESTS */}
        {tab === "requests" && (
          <div className="border border-[#DCE3DE] bg-white overflow-x-auto">
            {data.requests.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#68756D]">
                No service requests yet. <Link href="/quote" className="text-[#176B3A] font-semibold underline">Request a quote</Link>
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F7F9F7] border-b border-[#DCE3DE] uppercase text-[#68756D]">
                  <tr>
                    <th className="p-3.5">Reference</th>
                    <th className="p-3.5">Service</th>
                    <th className="p-3.5">Location</th>
                    <th className="p-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3EF]">
                  {data.requests.map((r) => (
                    <tr key={String(r.id)}>
                      <td className="p-3.5 font-mono font-bold text-[#176B3A]">{String(r.reference_number)}</td>
                      <td className="p-3.5 font-medium">{String(r.service_name)}</td>
                      <td className="p-3.5 text-[#68756D]">{String(r.property_location)}</td>
                      <td className="p-3.5 font-semibold text-[#0D261C]">{String(r.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* TAB: PROPERTIES */}
        {tab === "properties" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-3">
              {data.properties.length === 0 ? (
                <div className="border border-[#DCE3DE] bg-white p-8 text-sm text-[#68756D]">
                  No properties registered yet.
                </div>
              ) : (
                data.properties.map((p) => (
                  <div key={String(p.id)} className="border border-[#DCE3DE] bg-white p-5">
                    <h3 className="font-heading font-bold text-[#0D261C]">{String(p.property_name)}</h3>
                    <p className="text-xs text-[#68756D] mt-1">
                      {String(p.property_type)} • {String(p.location)} {p.estimated_size ? `• ${p.estimated_size}` : ""}
                    </p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAddProperty} className="lg:col-span-5 border border-[#DCE3DE] bg-white p-6 space-y-4">
              <h3 className="font-heading text-base font-bold text-[#0D261C] flex items-center gap-2">
                <Plus className="h-4 w-4 text-[#176B3A]" /> Register a Property
              </h3>
              <input required placeholder="Property Name" value={propForm.propertyName} onChange={(e) => setPropForm({ ...propForm, propertyName: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-sm" />
              <input required placeholder="Location" value={propForm.location} onChange={(e) => setPropForm({ ...propForm, location: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-sm" />
              <input placeholder="Estimated Size" value={propForm.estimatedSize} onChange={(e) => setPropForm({ ...propForm, estimatedSize: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-sm" />
              <button type="submit" className="w-full bg-[#176B3A] py-2.5 text-xs font-semibold text-white">Add Property</button>
            </form>
          </div>
        )}

        {/* TAB: FEEDBACK */}
        {tab === "feedback" && (
          <div className="max-w-xl border border-[#DCE3DE] bg-white p-6 space-y-4">
            <h3 className="font-heading text-lg font-bold text-[#0D261C]">Submit Feedback or Complaint</h3>
            <form onSubmit={handleFeedback} className="space-y-4">
              <select value={fbForm.feedbackType} onChange={(e) => setFbForm({ ...fbForm, feedbackType: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-sm">
                <option>Feedback</option>
                <option>Complaint</option>
                <option>Additional Service Request</option>
              </select>
              <input required placeholder="Subject" value={fbForm.subject} onChange={(e) => setFbForm({ ...fbForm, subject: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-sm" />
              <textarea rows={4} required placeholder="Share details with Ecogreen..." value={fbForm.message} onChange={(e) => setFbForm({ ...fbForm, message: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-sm" />
              <button type="submit" className="bg-[#176B3A] px-6 py-2.5 text-xs font-semibold text-white">Submit</button>
            </form>
          </div>
        )}

        {/* TAB: LOGIN & SECURITY */}
        {tab === "security" && (
          <AccountSecurityForm
            initialName={data.user.fullName}
            initialEmail={data.user.email}
            initialPhone={String(data.customer.phone || "")}
            initialAvatar={data.user.avatarUrl || ""}
            onUpdated={() => {
              setNotice("Your profile picture, name, or login details have been updated.");
              loadPortal();
            }}
          />
        )}
      </main>
    </div>
  );
}
