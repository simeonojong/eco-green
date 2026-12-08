"use client";

import React, { useState } from "react";
import {
  Printer,
  TrendingUp,
  DollarSign,
  Briefcase,
  CheckCircle2,
  BarChart3,
  FileSpreadsheet,
  Clock,
  SlidersHorizontal,
} from "lucide-react";

interface OverviewData {
  cloudConnected?: boolean;
  metrics?: Record<string, number>;
  pipelineFunnel?: { stage: string; count: number }[];
  revenueByMethod?: { method: string; amount: number; count: number }[];
  mostRequestedServices?: { service_name: string; count: number }[];
  recentInquiries?: {
    id: number;
    reference_number: string;
    full_name: string;
    company_name?: string | null;
    service_name: string;
    status: string;
    payment_status?: string;
    ceo_price?: number | null;
    ceo_currency?: string;
    created_at: string;
  }[];
  recentPayments?: {
    id: number;
    receipt_number: string;
    customer_name: string;
    service_name: string;
    amount: number;
    currency: string;
    payment_method: string;
    payment_date: string;
  }[];
  recentActivity?: {
    id: number;
    actor_name: string;
    actor_role: string;
    action: string;
    note: string | null;
    created_at: string;
  }[];
}

const REPORT_SECTIONS = [
  { id: "summary", label: "Executive KPI & Financial Summary" },
  { id: "pipeline", label: "Operations Pipeline & Inquiries" },
  { id: "payments", label: "Payments & Receipts Ledger" },
  { id: "quotations", label: "Issued Quotations" },
  { id: "field", label: "Field Work & Progress" },
  { id: "messages", label: "Website Contact Messages" },
  { id: "activity", label: "Audit & Workflow Activity" },
] as const;

export function ExecutiveAnalyticsPanel({
  overview,
  roleName,
  onRefresh,
}: {
  overview: OverviewData | null;
  roleName: string;
  onRefresh: () => void;
}) {
  const m = overview?.metrics || {};
  const funnel = overview?.pipelineFunnel || [];
  const methods = overview?.revenueByMethod || [];
  const topServices = overview?.mostRequestedServices || [];
  const recentInquiries = overview?.recentInquiries || [];
  const recentPayments = overview?.recentPayments || [];
  const recentActivity = overview?.recentActivity || [];

  // Custom Multi-Section PDF Report Builder state
  const [selectedSections, setSelectedSections] = useState<string[]>([
    "summary",
    "pipeline",
    "payments",
    "quotations",
    "field",
  ]);
  const [reportTitle, setReportTitle] = useState("EcoGreen Executive Operations & Finance Report");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  function toggleSection(id: string) {
    setSelectedSections((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  }

  function buildCustomReportUrl() {
    const params = new URLSearchParams();
    params.set("type", "custom");
    params.set("sections", selectedSections.join(","));
    if (reportTitle.trim()) params.set("title", reportTitle.trim());
    if (fromDate) params.set("from", fromDate);
    if (toDate) params.set("to", toDate);
    return `/api/reports/pdf?${params.toString()}`;
  }

  const fmtUsd = (n: number) =>
    `$${Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const maxFunnel = Math.max(1, ...funnel.map((f) => f.count));
  const maxService = Math.max(1, ...topServices.map((s) => s.count));
  const maxMethod = Math.max(1, ...methods.map((x) => x.amount));

  return (
    <div className="space-y-6">
      {/* Live Sync Status & Quick Reports Header */}
      <div className="bg-[#103D2B] text-white p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#8FD16A]">
            <span className="h-2 w-2 rounded-full bg-[#65A844]" />
            <span>Live Unified Analytics &bull; {roleName} View</span>
          </div>
          <h2 className="mt-1 font-heading text-xl sm:text-2xl font-extrabold">
            Executive Performance &amp; Financial Intelligence
          </h2>
          <p className="text-xs text-white/75 mt-1">
            Connected live to Operations Pipeline, Payments, Quotations, Field Execution &amp; Contact Inquiries.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 border border-white/30 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
          >
            Refresh Live Data
          </button>
          <a
            href="/api/reports/pdf?type=finance_summary"
            className="inline-flex items-center gap-1.5 bg-[#65A844] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#176B3A]"
          >
            <Printer className="h-3.5 w-3.5" /> Financial PDF
          </a>
          <a
            href="/api/reports/pdf?type=crm_pipeline"
            className="inline-flex items-center gap-1.5 bg-white text-[#103D2B] px-3.5 py-2 text-xs font-semibold hover:bg-[#F5F8F4]"
          >
            <Printer className="h-3.5 w-3.5" /> Pipeline PDF
          </a>
        </div>
      </div>

      {/* Row 1: Financial KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="border border-[#DDE5DF] bg-white p-4 sm:p-5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#68756D] flex items-center gap-1.5">
            <DollarSign className="h-3.5 w-3.5 text-[#176B3A]" /> Total Billed (USD)
          </p>
          <p className="mt-2 font-heading text-2xl sm:text-3xl font-extrabold text-[#103D2B]">
            {fmtUsd(m.totalBilledUsd ?? 0)}
          </p>
          <p className="text-[11px] text-[#68756D] mt-1">{m.acceptedQuotations ?? 0} approved/accepted quotes</p>
        </div>
        <div className="border border-emerald-300 bg-emerald-50/60 p-4 sm:p-5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-900 flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#176B3A]" /> Total Collected
          </p>
          <p className="mt-2 font-heading text-2xl sm:text-3xl font-extrabold text-[#176B3A]">
            {fmtUsd(m.totalCollectedUsd ?? 0)}
          </p>
          <p className="text-[11px] text-emerald-900 mt-1">
            {m.totalPaymentsCount ?? 0} confirmed receipt(s) &bull; {m.collectionRate ?? 0}% collected
          </p>
        </div>
        <div className="border border-[#DDE5DF] bg-white p-4 sm:p-5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#68756D]">Balance Receivable</p>
          <p className="mt-2 font-heading text-2xl sm:text-3xl font-extrabold text-[#103D2B]">
            {fmtUsd(m.totalBalanceUsd ?? 0)}
          </p>
          <p className="text-[11px] text-[#68756D] mt-1">Across {m.totalCustomers ?? 0} active client(s)</p>
        </div>
        <div className="border border-[#DDE5DF] bg-white p-4 sm:p-5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#68756D] flex items-center gap-1.5">
            <TrendingUp className="h-3.5 w-3.5 text-[#176B3A]" /> Conversion Rate
          </p>
          <p className="mt-2 font-heading text-2xl sm:text-3xl font-extrabold text-[#103D2B]">
            {m.conversionRate ?? 0}%
          </p>
          <p className="text-[11px] text-[#68756D] mt-1">
            {m.totalInquiries ?? 0} inquiries &rarr; {m.completedServices ?? 0} completed
          </p>
        </div>
      </div>

      {/* Row 2: Operations Mini-KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "New Requests", val: m.newInquiries ?? 0, color: "text-amber-700" },
          { label: "Pending Quote Approval", val: m.pendingQuotations ?? 0, color: "text-purple-800" },
          { label: "Active Field Execution", val: (m.scheduledServices ?? 0) + (m.inProgressServices ?? 0), color: "text-blue-800" },
          { label: "Unread Contact Messages", val: m.unreadMessages ?? 0, color: "text-[#176B3A]" },
        ].map((item) => (
          <div key={item.label} className="border border-[#DDE5DF] bg-white px-4 py-3 flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#526058]">{item.label}</span>
            <span className={`font-heading text-xl font-extrabold ${item.color}`}>{item.val}</span>
          </div>
        ))}
      </div>

      {/* CUSTOM MULTI-SECTION TOGGLEABLE PDF REPORT BUILDER */}
      <div className="border-2 border-[#103D2B] bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-heading text-base font-bold text-[#103D2B] flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-[#176B3A]" />
              Custom Multi-Section PDF Report Builder
            </h3>
            <p className="text-xs text-[#68756D] mt-0.5">
              Toggle any combination of modules below, set an optional date range, and generate a branded executive PDF report.
            </p>
          </div>
          <div className="flex gap-2 text-[11px]">
            <button
              type="button"
              onClick={() => setSelectedSections(REPORT_SECTIONS.map((s) => s.id))}
              className="text-[#176B3A] font-semibold underline cursor-pointer"
            >
              Select All
            </button>
            <span className="text-[#CBD6CE]">|</span>
            <button
              type="button"
              onClick={() => setSelectedSections(["summary"])}
              className="text-[#68756D] font-semibold underline cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Toggleable Section Pills */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {REPORT_SECTIONS.map((sec) => {
            const checked = selectedSections.includes(sec.id);
            return (
              <label
                key={sec.id}
                className={`flex items-center gap-2.5 border px-3 py-2.5 text-xs font-semibold cursor-pointer transition-colors ${
                  checked
                    ? "border-[#176B3A] bg-[#F5F8F4] text-[#103D2B]"
                    : "border-[#DDE5DF] bg-white text-[#68756D] hover:border-[#176B3A]/50"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleSection(sec.id)}
                  className="accent-[#176B3A] h-4 w-4"
                />
                <span>{sec.label}</span>
              </label>
            );
          })}
        </div>

        {/* Custom Title + Date Range + Print Button */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1 text-xs">
          <div className="sm:col-span-5">
            <label className="block text-[10px] font-bold uppercase text-[#68756D] mb-1">Report Title</label>
            <input
              type="text"
              value={reportTitle}
              onChange={(e) => setReportTitle(e.target.value)}
              className="w-full border border-[#CBD6CE] px-3 py-2 text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-bold uppercase text-[#68756D] mb-1">From Date</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full border border-[#CBD6CE] px-2.5 py-2 text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-bold uppercase text-[#68756D] mb-1">To Date</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full border border-[#CBD6CE] px-2.5 py-2 text-xs"
            />
          </div>
          <div className="sm:col-span-3 flex items-end">
            <a
              href={selectedSections.length > 0 ? buildCustomReportUrl() : "#"}
              onClick={(e) => {
                if (selectedSections.length === 0) e.preventDefault();
              }}
              className={`w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white transition-colors ${
                selectedSections.length > 0
                  ? "bg-[#176B3A] hover:bg-[#103D2B]"
                  : "bg-gray-400 cursor-not-allowed"
              }`}
            >
              <FileSpreadsheet className="h-4 w-4" />
              Print Custom PDF ({selectedSections.length})
            </a>
          </div>
        </div>
      </div>

      {/* VISUAL ANALYTICS CHARTS ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pipeline Funnel Chart */}
        <div className="border border-[#DDE5DF] bg-white p-5 sm:p-6 space-y-4">
          <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-[#103D2B] flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#176B3A]" />
            Live Operations Pipeline Funnel
          </h3>
          {funnel.length === 0 ? (
            <p className="text-xs text-[#68756D]">No pipeline activity yet.</p>
          ) : (
            <div className="space-y-3">
              {funnel.map((f) => {
                const pct = Math.round((f.count / maxFunnel) * 100);
                return (
                  <div key={f.stage} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#202B25]">{f.stage}</span>
                      <span className="font-mono font-bold text-[#176B3A]">{f.count}</span>
                    </div>
                    <div className="h-2.5 w-full bg-[#EEF3EF] overflow-hidden">
                      <div
                        className="h-full bg-[#176B3A] transition-all duration-300"
                        style={{ width: `${Math.max(f.count > 0 ? 8 : 0, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Revenue by Payment Method + Most Requested Services */}
        <div className="border border-[#DDE5DF] bg-white p-5 sm:p-6 space-y-5">
          <div>
            <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-[#103D2B] flex items-center gap-2 mb-3">
              <DollarSign className="h-4 w-4 text-[#176B3A]" />
              Collections by Payment Method
            </h3>
            {methods.length === 0 ? (
              <p className="text-xs text-[#68756D]">No payments collected yet.</p>
            ) : (
              <div className="space-y-2.5">
                {methods.map((item) => (
                  <div key={item.method} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-[#202B25]">
                        {item.method} ({item.count})
                      </span>
                      <span className="font-bold text-[#176B3A]">{fmtUsd(item.amount)}</span>
                    </div>
                    <div className="h-2 w-full bg-[#EEF3EF]">
                      <div
                        className="h-full bg-[#65A844]"
                        style={{ width: `${Math.max(10, Math.round((item.amount / maxMethod) * 100))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-[#EEF3EF] pt-4">
            <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-[#103D2B] flex items-center gap-2 mb-3">
              <Briefcase className="h-4 w-4 text-[#176B3A]" />
              Most Requested Services (Live DB)
            </h3>
            {topServices.length === 0 ? (
              <p className="text-xs text-[#68756D]">No service requests logged yet.</p>
            ) : (
              <div className="space-y-2.5">
                {topServices.map((s) => (
                  <div key={s.service_name} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-[#202B25] truncate pr-2">{s.service_name}</span>
                      <span className="font-bold text-[#103D2B] shrink-0">{s.count}</span>
                    </div>
                    <div className="h-2 w-full bg-[#EEF3EF]">
                      <div
                        className="h-full bg-[#103D2B]"
                        style={{ width: `${Math.max(10, Math.round((s.count / maxService) * 100))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* RECENT PAYMENTS (WITH PRINT RECEIPT PDF) + RECENT INQUIRIES */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="border border-[#DDE5DF] bg-white p-5 sm:p-6">
          <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-[#103D2B] mb-4">
            Recent Confirmed Payments (Live)
          </h3>
          {recentPayments.length === 0 ? (
            <p className="text-xs text-[#68756D]">No payments confirmed yet.</p>
          ) : (
            <div className="divide-y divide-[#EEF3EF]">
              {recentPayments.map((p) => (
                <div key={p.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-semibold text-[#103D2B]">
                      <span className="font-mono text-[#176B3A] mr-1.5">{p.receipt_number}</span>
                      {p.customer_name}
                    </p>
                    <p className="text-[11px] text-[#68756D]">
                      {p.payment_method} &bull; {p.payment_date}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#176B3A]">
                      {p.currency} {Number(p.amount).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </span>
                    <a
                      href={`/api/reports/pdf?type=receipt&paymentId=${p.id}`}
                      className="inline-flex items-center gap-1 border border-[#103D2B] px-2 py-1 text-[10px] font-semibold text-[#103D2B] hover:bg-[#103D2B] hover:text-white"
                    >
                      <Printer className="h-3 w-3" /> Receipt PDF
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border border-[#DDE5DF] bg-white p-5 sm:p-6">
          <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-[#103D2B] mb-4">
            Recent Client Requests &amp; Live Stages
          </h3>
          {recentInquiries.length === 0 ? (
            <p className="text-xs text-[#68756D]">No inquiries yet.</p>
          ) : (
            <div className="divide-y divide-[#EEF3EF]">
              {recentInquiries.map((r) => (
                <div key={r.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-semibold text-[#103D2B]">
                      <span className="font-mono text-[#176B3A] mr-1.5">{r.reference_number}</span>
                      {r.full_name}
                    </p>
                    <p className="text-[11px] text-[#68756D]">{r.service_name}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {r.payment_status === "Paid" && (
                      <span className="bg-[#176B3A] text-white px-2 py-0.5 text-[10px] font-bold">Paid</span>
                    )}
                    <span className="bg-[#F5F8F4] border border-[#DDE5DF] px-2 py-0.5 text-[10px] font-semibold text-[#103D2B]">
                      {r.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* LIVE SYSTEM ACTIVITY STREAM */}
      {recentActivity.length > 0 && (
        <div className="border border-[#DDE5DF] bg-white p-5 sm:p-6 space-y-3">
          <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-[#103D2B] flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#176B3A]" />
            Live Cross-Team Activity Feed
          </h3>
          <div className="divide-y divide-[#EEF3EF] text-xs">
            {recentActivity.map((ev) => (
              <div key={ev.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-[#202B25]">
                  <strong className="text-[#103D2B]">{ev.action}</strong> — {ev.actor_name}{" "}
                  <span className="text-[#68756D]">({ev.actor_role})</span>
                  {ev.note ? <span className="text-[#526058]">: {ev.note}</span> : null}
                </p>
                <span className="text-[10px] text-[#68756D]">
                  {String(ev.created_at).slice(0, 16).replace("T", " ")}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
