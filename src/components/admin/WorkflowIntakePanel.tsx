"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  ClipboardList,
  Wrench,
  DollarSign,
  CheckCircle2,
  Send,
  Calendar,
  MapPin,
  Phone,
  Mail,
  RefreshCw,
  Clock,
  CreditCard,
  Copy,
  ExternalLink,
  KeyRound,
  Activity,
  Trash2,
  Loader2,
  CheckCheck,
  AlertCircle,
  Printer,
  Search,
  X,
} from "lucide-react";
import { StageProgressBar } from "@/components/workflow/StageProgressBar";

interface WorkflowRequest {
  id: number;
  reference_number: string;
  source_form: string;
  full_name: string;
  company_name: string | null;
  customer_type: string;
  phone: string;
  email: string | null;
  whatsapp: string | null;
  service_name: string;
  property_type: string;
  property_location: string;
  estimated_size: string | null;
  preferred_date: string | null;
  service_frequency: string;
  additional_requirements: string | null;
  status: string;
  workflow_stage: string;
  routed_to_role: string;
  tech_visible: boolean;
  assigned_team: string | null;
  assessment_date: string | null;
  receptionist_notes: string | null;
  assessment_findings: string | null;
  ceo_price: number | null;
  ceo_currency: string;
  ceo_notes: string | null;
  quotation_number: string | null;
  portal_email: string | null;
  portal_user_created: boolean;
  client_decision: string | null;
  payment_status: string;
  amount_paid: number;
  work_progress: number;
  scheduled_work_date: string | null;
  last_followup_at: string | null;
  delivery_summary: string | null;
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
  recorded_by: string;
}

interface HistoryEvent {
  id: number;
  request_id: number;
  actor_name: string;
  actor_role: string;
  action: string;
  note: string | null;
  created_at: string;
}

interface TechUser {
  id: number;
  full_name: string;
  role_name: string;
}

interface DispatchReceipt {
  credentials?: {
    email: string;
    password: string | null;
    isNewAccount: boolean;
    loginUrl: string;
  };
  delivery?: {
    emailStatus?: string;
    whatsappStatus?: string;
    whatsappSent?: boolean;
    whatsappDirectUrl?: string | null;
    whatsappMessage?: string;
  };
}

type PhaseTab = "intake" | "assessment" | "approval" | "payments" | "execution" | "completed";

export function WorkflowIntakePanel({
  roleSlug,
  permissions = [],
  onToast,
}: {
  roleSlug: string;
  permissions?: string[];
  onToast: (msg: string) => void;
}) {
  const isSuper = roleSlug === "super_admin";
  const canIntake =
    isSuper ||
    roleSlug === "receptionist" ||
    permissions.includes("workflow.receptionist") ||
    permissions.includes("inquiries.manage");
  const canTechnician =
    isSuper ||
    roleSlug === "technician" ||
    permissions.includes("workflow.technician") ||
    permissions.includes("appointments.manage");
  const canApproveQuote =
    isSuper ||
    roleSlug === "ceo" ||
    roleSlug === "receptionist" ||
    roleSlug === "management" ||
    permissions.includes("workflow.ceo") ||
    permissions.includes("quotations.manage") ||
    permissions.includes("inquiries.manage");

  const defaultPhase: PhaseTab =
    roleSlug === "ceo"
      ? "approval"
      : roleSlug === "technician"
        ? "execution"
        : "intake";

  const [phase, setPhase] = useState<PhaseTab>(defaultPhase);
  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState<WorkflowRequest[]>([]);
  const [history, setHistory] = useState<HistoryEvent[]>([]);
  const [payments, setPayments] = useState<CloudPaymentItem[]>([]);
  const [technicians, setTechnicians] = useState<TechUser[]>([]);
  const [receipts, setReceipts] = useState<Record<number, DispatchReceipt>>({});
  const [cardNotice, setCardNotice] = useState<Record<number, { type: "success" | "error"; text: string }>>({});
  const [busyAction, setBusyAction] = useState<{ id: number; action: string } | null>(null);
  const [confirmDeletePayId, setConfirmDeletePayId] = useState<number | null>(null);
  const [extraPaymentOpen, setExtraPaymentOpen] = useState<Record<number, boolean>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [searchAllPhases, setSearchAllPhases] = useState(false);

  // Per-card inline inputs
  const [drafts, setDrafts] = useState<
    Record<
      number,
      {
        assignedTeam: string;
        assessmentDate: string;
        scheduledWorkDate: string;
        receptionistNotes: string;
        assessmentFindings: string;
        ceoPrice: string;
        ceoCurrency: "USD" | "LRD";
        ceoNotes: string;
        paymentAmount: string;
        paymentMethod: string;
        paymentReference: string;
        workProgress: string;
        followupMessage: string;
      }
    >
  >({});

  const loadWorkflow = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/workflow");
      if (res.ok) {
        const data = await res.json();
        setRequests(data.requests || []);
        setHistory(data.history || []);
        setPayments(data.payments || []);
        setTechnicians(data.technicians || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkflow();
  }, [loadWorkflow]);

  const getDraft = (r: WorkflowRequest) => {
    const balance = Math.max(0, Number(r.ceo_price || 0) - Number(r.amount_paid || 0));
    return (
      drafts[r.id] || {
        assignedTeam: r.assigned_team || technicians[0]?.full_name || "Field Assessment Team",
        assessmentDate: r.assessment_date || r.preferred_date || "",
        scheduledWorkDate: r.scheduled_work_date || r.preferred_date || "",
        receptionistNotes: r.receptionist_notes || "",
        assessmentFindings: r.assessment_findings || "",
        ceoPrice: r.ceo_price ? String(r.ceo_price) : "",
        ceoCurrency: (r.ceo_currency === "LRD" ? "LRD" : "USD") as "USD" | "LRD",
        ceoNotes: r.ceo_notes || "Net 15 days upon approval. Includes supervised crew & PPE.",
        paymentAmount: balance > 0 ? String(balance) : "",
        paymentMethod: "Mobile Money (Lonestar / Orange)",
        paymentReference: "",
        workProgress: String(r.work_progress || 50),
        followupMessage: "",
      }
    );
  };

  const setDraftField = (r: WorkflowRequest, field: string, value: string) => {
    const cur = getDraft(r);
    setDrafts((prev) => ({
      ...prev,
      [r.id]: { ...cur, [field]: value },
    }));
  };

  const isBusy = (id: number, action?: string) =>
    busyAction !== null && busyAction.id === id && (!action || busyAction.action === action);

  async function runAction(
    payload: Record<string, unknown>,
    successMsg: string,
    cardIdOverride?: number
  ) {
    const cardId = cardIdOverride ?? Number(payload.id);
    const actionKey = String(payload.action);
    setBusyAction({ id: cardId, action: actionKey });
    setCardNotice((prev) => {
      const next = { ...prev };
      delete next[cardId];
      return next;
    });

    try {
      const res = await fetch("/api/workflow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        const errMsg = data.error || "Action failed.";
        setCardNotice((prev) => ({ ...prev, [cardId]: { type: "error", text: errMsg } }));
        onToast(errMsg);
      } else {
        setCardNotice((prev) => ({ ...prev, [cardId]: { type: "success", text: successMsg } }));
        onToast(successMsg);
        if (data.credentials || data.delivery) {
          setReceipts((prev) => ({
            ...prev,
            [cardId]: {
              credentials: data.credentials || prev[cardId]?.credentials,
              delivery: data.delivery || prev[cardId]?.delivery,
            },
          }));
        }
        // Clear payment fields & collapse extra-payment toggle after recording payment
        if (actionKey === "record_payment") {
          setDrafts((prev) => {
            const cur = prev[cardId];
            if (!cur) return prev;
            return { ...prev, [cardId]: { ...cur, paymentAmount: "", paymentReference: "" } };
          });
          setExtraPaymentOpen((prev) => ({ ...prev, [cardId]: false }));
        }
        if (actionKey === "delete_payment") {
          setConfirmDeletePayId(null);
        }
        await loadWorkflow();
      }
    } catch {
      const errMsg = "Network error while processing request. Please try again.";
      setCardNotice((prev) => ({ ...prev, [cardId]: { type: "error", text: errMsg } }));
      onToast(errMsg);
    } finally {
      setBusyAction(null);
    }
  }

  function copyText(text: string, label: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => onToast(`${label} copied to clipboard.`));
    }
  }

  // Strict, non-overlapping phase buckets
  const buckets = {
    intake: requests.filter((r) => r.workflow_stage === "Pending Receptionist Review"),
    assessment: requests.filter((r) => r.workflow_stage === "Assessment Assigned"),
    approval: requests.filter(
      (r) =>
        r.workflow_stage === "Pending CEO Pricing" ||
        r.workflow_stage === "Approved for Technicians & CEO Pricing" ||
        r.workflow_stage === "Priced & Quotation Sent" ||
        r.workflow_stage === "Quote Accepted"
    ),
    payments: requests.filter(
      (r) =>
        r.ceo_price !== null &&
        r.workflow_stage !== "Pending Receptionist Review" &&
        r.workflow_stage !== "Assessment Assigned"
    ),
    execution: requests.filter(
      (r) =>
        r.workflow_stage === "Payment Confirmed" ||
        r.workflow_stage === "Work Scheduled" ||
        r.workflow_stage === "In Field Execution"
    ),
    completed: requests.filter((r) => r.workflow_stage === "Completed"),
  };

  const phaseList = searchAllPhases && searchQuery.trim() ? requests : buckets[phase];
  const filteredRequests = phaseList.filter((r) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const hay = [
      r.reference_number,
      r.quotation_number,
      r.full_name,
      r.company_name,
      r.phone,
      r.whatsapp,
      r.email,
      r.portal_email,
      r.service_name,
      r.property_location,
      r.assigned_team,
      r.workflow_stage,
      r.payment_status,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  });

  const phaseTabs: { id: PhaseTab; step: string; label: string; count: number; icon: React.ComponentType<{ className?: string }>; badgeColor: string; visible: boolean }[] = [
    { id: "intake", step: "1", label: "New Requests", count: buckets.intake.length, icon: ClipboardList, badgeColor: "bg-amber-600", visible: canIntake },
    { id: "assessment", step: "2", label: "Site Assessments", count: buckets.assessment.length, icon: Wrench, badgeColor: "bg-blue-600", visible: canTechnician || canIntake },
    { id: "approval", step: "3", label: "Quote Approval", count: buckets.approval.length, icon: DollarSign, badgeColor: "bg-purple-700", visible: canApproveQuote },
    { id: "payments", step: "4", label: "Payments & Receipts", count: buckets.payments.length, icon: CreditCard, badgeColor: "bg-teal-700", visible: canApproveQuote },
    { id: "execution", step: "5", label: "Field Execution", count: buckets.execution.length, icon: Activity, badgeColor: "bg-[#176B3A]", visible: canTechnician || canIntake },
    { id: "completed", step: "6", label: "Completed Jobs", count: buckets.completed.length, icon: CheckCheck, badgeColor: "bg-[#103D2B]", visible: true },
  ];

  const btnBase =
    "inline-flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed";

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-white border border-[#DDE5DF] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-base font-bold text-[#103D2B]">
            Client Operations Pipeline (Step 1 &rarr; Step 6)
          </h2>
          <p className="text-xs text-[#68756D] mt-0.5">
            Each tab handles one clear phase of the client lifecycle — no duplicate actions. Select a phase below to work on requests at that exact stage.
          </p>
        </div>
        <button
          type="button"
          onClick={loadWorkflow}
          disabled={loading}
          className={`${btnBase} border border-[#176B3A] bg-[#F5F8F4] px-3.5 py-2 text-[#103D2B] hover:bg-[#176B3A] hover:text-white shrink-0`}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          {loading ? "Refreshing..." : "Refresh Pipeline"}
        </button>
      </div>

      {/* 6 Distinct Phase Tabs */}
      <div className="flex flex-nowrap sm:flex-wrap overflow-x-auto no-scrollbar gap-2 -mx-4 px-4 sm:mx-0 sm:px-0 pb-1">
        {phaseTabs
          .filter((t) => t.visible)
          .map((t) => {
            const Icon = t.icon;
            const active = phase === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setPhase(t.id)}
                className={`${btnBase} px-3.5 py-2.5 border whitespace-nowrap shrink-0 ${
                  active
                    ? "bg-[#103D2B] text-white border-[#103D2B] shadow-xs"
                    : "bg-white text-[#202B25] border-[#DDE5DF] hover:border-[#176B3A]"
                }`}
              >
                <span
                  className={`h-4 w-4 rounded-full text-[10px] font-bold flex items-center justify-center ${
                    active ? "bg-[#8FD16A] text-[#103D2B]" : "bg-[#EEF3EF] text-[#103D2B]"
                  }`}
                >
                  {t.step}
                </span>
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
                <span className={`rounded-full ${t.badgeColor} text-white px-1.5 py-0.5 text-[10px]`}>
                  {t.count}
                </span>
              </button>
            );
          })}
      </div>

      {/* Instant Search Bar */}
      <div className="bg-white border border-[#DDE5DF] p-3 flex flex-col sm:flex-row sm:items-center gap-2.5">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-[#68756D] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by client name, company, phone, email, reference #, quote #, service, location, or team..."
            className="w-full border border-[#CBD6CE] bg-[#F7F9F7] focus:bg-white pl-9 pr-9 py-2 text-xs text-[#103D2B] focus:border-[#176B3A] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#68756D] hover:text-[#103D2B] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#202B25] cursor-pointer shrink-0 px-2">
          <input
            type="checkbox"
            checked={searchAllPhases}
            onChange={(e) => setSearchAllPhases(e.target.checked)}
            className="accent-[#176B3A] h-3.5 w-3.5"
          />
          <span>Search all 6 phases</span>
        </label>
        {searchQuery.trim() && (
          <span className="text-[11px] font-semibold text-[#176B3A] shrink-0">
            {filteredRequests.length} match{filteredRequests.length === 1 ? "" : "es"}
          </span>
        )}
      </div>

      {/* Phase Cards */}
      <div className="space-y-4">
        {filteredRequests.length === 0 ? (
          <div className="bg-white border border-[#DDE5DF] p-8 text-center text-xs text-[#68756D]">
            No requests currently in <strong>Phase {phaseTabs.find((t) => t.id === phase)?.step}: {phaseTabs.find((t) => t.id === phase)?.label}</strong>.
          </div>
        ) : (
          filteredRequests.map((r) => {
            const d = getDraft(r);
            const reqHistory = history.filter((h) => h.request_id === r.id).slice(0, 6);
            const reqPayments = payments.filter((p) => p.request_id === r.id);
            const receipt = receipts[r.id];
            const notice = cardNotice[r.id];
            const quotedAmount = Number(r.ceo_price || 0);
            const amountPaid = Number(r.amount_paid || 0);
            const balanceDue = Math.max(0, Number((quotedAmount - amountPaid).toFixed(2)));
            const isFullyPaid = quotedAmount > 0 && amountPaid >= quotedAmount;

            return (
              <div key={r.id} className="bg-white border border-[#DDE5DF] p-4 sm:p-5 space-y-4 shadow-2xs">
                {/* Inline Feedback Banner right on this card */}
                {notice && (
                  <div
                    className={`flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-semibold border ${
                      notice.type === "success"
                        ? "bg-emerald-50 border-emerald-400 text-emerald-950"
                        : "bg-red-50 border-red-300 text-red-900"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      {notice.type === "success" ? (
                        <CheckCircle2 className="h-4 w-4 text-[#176B3A] shrink-0" />
                      ) : (
                        <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
                      )}
                      {notice.text}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setCardNotice((prev) => {
                          const next = { ...prev };
                          delete next[r.id];
                          return next;
                        })
                      }
                      className="text-[11px] underline opacity-75 hover:opacity-100 cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                )}

                {/* Top Row */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 border-b border-[#EEF3EF] pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#176B3A]">{r.reference_number}</span>
                      {r.quotation_number && (
                        <span className="font-mono text-[10px] font-bold px-2 py-0.5 bg-emerald-50 border border-emerald-300 text-emerald-900">
                          {r.quotation_number}
                        </span>
                      )}
                      <span className="text-[10px] font-bold px-2 py-0.5 bg-[#103D2B] text-[#8FD16A]">
                        {r.workflow_stage}
                      </span>
                      {isFullyPaid ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 bg-[#176B3A] text-white">
                          <CheckCircle2 className="h-3 w-3" /> FULLY PAID
                        </span>
                      ) : amountPaid > 0 ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 bg-amber-100 text-amber-900 border border-amber-300">
                          PARTIALLY PAID ({r.ceo_currency} {amountPaid.toFixed(2)})
                        </span>
                      ) : null}
                      {r.client_decision === "Accepted" && (
                        <span className="text-[10px] font-bold px-2 py-0.5 bg-blue-100 text-blue-900 border border-blue-300">
                          Client Accepted
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 font-heading text-base font-bold text-[#141D18]">
                      {r.service_name} — {r.full_name}
                      {r.company_name ? ` (${r.company_name})` : ""}
                    </h3>
                  </div>
                  <p className="text-[11px] text-[#68756D] flex items-center gap-1 shrink-0">
                    <Clock className="h-3 w-3" />
                    {String(r.created_at).slice(0, 16).replace("T", " ")}
                  </p>
                </div>

                {/* Stage-by-Stage Visual Progress Bar */}
                <StageProgressBar
                  workflowStage={r.workflow_stage}
                  clientDecision={r.client_decision}
                  paymentStatus={r.payment_status}
                  workProgress={r.work_progress}
                />

                {/* Customer & Property Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs bg-[#F7F9F7] p-3 border border-[#EEF3EF]">
                  <div className="flex items-start gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-[#176B3A] mt-0.5 shrink-0" />
                    <div>
                      <p className="text-[10px] uppercase text-[#68756D]">Phone / WhatsApp</p>
                      <p className="font-semibold text-[#141D18]">{r.phone}</p>
                      {r.whatsapp && <p className="text-[11px] text-[#68756D]">WA: {r.whatsapp}</p>}
                    </div>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-[#176B3A] mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase text-[#68756D]">Email &amp; Portal</p>
                      <p className="font-semibold text-[#141D18] truncate">{r.email || "No email provided"}</p>
                      {r.portal_email && (
                        <p className="text-[11px] text-[#176B3A] truncate">Portal: {r.portal_email}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#176B3A] mt-0.5 shrink-0" />
                    <div>
                      <p className="text-[10px] uppercase text-[#68756D]">Property &amp; Location</p>
                      <p className="font-semibold text-[#141D18]">{r.property_location}</p>
                      <p className="text-[11px] text-[#68756D]">
                        {r.property_type}
                        {r.estimated_size ? ` (${r.estimated_size})` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#176B3A] mt-0.5 shrink-0" />
                    <div>
                      <p className="text-[10px] uppercase text-[#68756D]">Schedule &amp; Team</p>
                      <p className="font-semibold text-[#141D18]">
                        {r.scheduled_work_date || r.assessment_date || r.preferred_date || "Flexible"}
                      </p>
                      {r.assigned_team && (
                        <p className="text-[11px] text-[#176B3A] font-semibold">Team: {r.assigned_team}</p>
                      )}
                    </div>
                  </div>
                </div>

                {r.additional_requirements && (
                  <p className="text-xs text-[#202B25] bg-white border-l-2 border-[#176B3A] pl-3 py-1">
                    <span className="font-bold">Client Notes:</span> {r.additional_requirements}
                  </p>
                )}

                {/* Pricing & Payment Summary (when quoted) */}
                {r.ceo_price !== null && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                    <div className="p-3 bg-emerald-50 border border-emerald-300">
                      <p className="font-bold text-emerald-900 text-[10px] uppercase">
                        Approved Quote {r.quotation_number ? `(${r.quotation_number})` : ""}
                      </p>
                      <p className="mt-0.5 text-base font-extrabold text-[#176B3A]">
                        {r.ceo_currency}{" "}
                        {quotedAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </p>
                      {r.ceo_notes && <p className="text-[11px] text-emerald-900 mt-0.5">{r.ceo_notes}</p>}
                    </div>
                    <div
                      className={`p-3 border ${
                        isFullyPaid
                          ? "bg-emerald-50 border-emerald-400"
                          : amountPaid > 0
                            ? "bg-amber-50 border-amber-300"
                            : "bg-[#F5F8F4] border-[#DDE5DF]"
                      }`}
                    >
                      <p className="font-bold text-[#103D2B] text-[10px] uppercase">Payment Status</p>
                      <p className="mt-0.5 text-base font-extrabold text-[#103D2B] flex items-center gap-1.5">
                        {isFullyPaid && <CheckCircle2 className="h-4 w-4 text-[#176B3A]" />}
                        {isFullyPaid ? "Fully Paid" : amountPaid > 0 ? "Partially Paid" : "Unpaid"}
                      </p>
                      <p className="text-[11px] text-[#526058]">
                        Paid: {r.ceo_currency} {amountPaid.toFixed(2)} • Balance: {r.ceo_currency}{" "}
                        {balanceDue.toFixed(2)}
                      </p>
                    </div>
                    <div className="p-3 bg-blue-50/70 border border-blue-200">
                      <p className="font-bold text-blue-900 text-[10px] uppercase">Client Portal &amp; Delivery</p>
                      <p className="mt-0.5 text-xs font-semibold text-blue-950">
                        {r.portal_user_created ? `Portal Active (${r.portal_email})` : "Portal Pending Approval"}
                      </p>
                      {r.delivery_summary && (
                        <p className="text-[11px] text-blue-900 mt-0.5">{r.delivery_summary}</p>
                      )}
                    </div>
                  </div>
                )}

                {/* AUTO-GENERATED CREDENTIALS & WHATSAPP DELIVERY RECEIPT */}
                {receipt && (
                  <div className="border-2 border-[#176B3A] bg-[#F5F8F4] p-4 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-bold text-[#103D2B] flex items-center gap-1.5">
                        <KeyRound className="h-4 w-4 text-[#176B3A]" />
                        Auto-Generated Client Portal Login &amp; Delivery Receipt
                      </p>
                      {receipt.delivery?.emailStatus && (
                        <span className="px-2 py-0.5 bg-white border border-[#DDE5DF] text-[10px] font-semibold text-[#103D2B]">
                          Email: {receipt.delivery.emailStatus}
                        </span>
                      )}
                    </div>

                    {receipt.credentials && (
                      <div className="bg-white border border-[#DDE5DF] p-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div>
                          <p className="text-[10px] uppercase text-[#68756D]">Portal Login URL</p>
                          <p className="font-mono font-semibold text-[#176B3A] break-all">
                            {receipt.credentials.loginUrl}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] uppercase text-[#68756D]">Login Email</p>
                          <p className="font-mono font-bold text-[#103D2B]">{receipt.credentials.email}</p>
                        </div>
                        <div>
                          <p className="text-[10px] uppercase text-[#68756D]">Auto-Generated Password</p>
                          <p className="font-mono font-bold text-[#176B3A]">
                            {receipt.credentials.password || "(Existing password kept)"}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2">
                      {receipt.delivery?.whatsappDirectUrl && (
                        <a
                          href={receipt.delivery.whatsappDirectUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`${btnBase} bg-[#25D366] text-white px-3.5 py-2 hover:bg-[#1da851]`}
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Send Quote &amp; Login on WhatsApp Now
                        </a>
                      )}
                      {receipt.delivery?.whatsappMessage && (
                        <button
                          type="button"
                          onClick={() => copyText(receipt.delivery!.whatsappMessage!, "Quote & login message")}
                          className={`${btnBase} border border-[#103D2B] bg-white px-3 py-2 text-[#103D2B] hover:bg-[#103D2B] hover:text-white`}
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Copy Full Message &amp; Login Details
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* ========================================================= */}
                {/* PHASE 1 ONLY: NEW REQUESTS & INITIAL ROUTING              */}
                {/* ========================================================= */}
                {phase === "intake" && canIntake && (
                  <div className="border-t border-[#EEF3EF] pt-3 space-y-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-amber-900">
                      Phase 1 Action: Route New Request
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                      <input
                        type="text"
                        value={d.assignedTeam}
                        onChange={(e) => setDraftField(r, "assignedTeam", e.target.value)}
                        placeholder="Field Assessment Team (if needed)"
                        className="w-full border border-[#CBD6CE] px-2.5 py-2 text-xs"
                      />
                      <input
                        type="date"
                        value={d.assessmentDate}
                        onChange={(e) => setDraftField(r, "assessmentDate", e.target.value)}
                        className="w-full border border-[#CBD6CE] px-2.5 py-2 text-xs"
                      />
                      <input
                        type="text"
                        value={d.receptionistNotes}
                        onChange={(e) => setDraftField(r, "receptionistNotes", e.target.value)}
                        placeholder="Intake notes for Technician / Management..."
                        className="w-full border border-[#CBD6CE] px-2.5 py-2 text-xs"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={isBusy(r.id)}
                        onClick={() =>
                          runAction(
                            {
                              action: "receptionist_assign_assessment",
                              id: r.id,
                              assignedTeam: d.assignedTeam,
                              assessmentDate: d.assessmentDate,
                              receptionistNotes: d.receptionistNotes,
                            },
                            "Moved to Phase 2: Site Assessments!"
                          )
                        }
                        className={`${btnBase} bg-blue-700 px-3.5 py-2 text-white hover:bg-blue-800`}
                      >
                        {isBusy(r.id, "receptionist_assign_assessment") ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Wrench className="h-3.5 w-3.5" />
                        )}
                        {isBusy(r.id, "receptionist_assign_assessment")
                          ? "Assigning..."
                          : "Needs Site Assessment → Move to Phase 2"}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy(r.id)}
                        onClick={() =>
                          runAction(
                            {
                              action: "receptionist_send_to_ceo",
                              id: r.id,
                              receptionistNotes: d.receptionistNotes,
                            },
                            "Moved to Phase 3: Quote Approval!"
                          )
                        }
                        className={`${btnBase} bg-[#176B3A] px-3.5 py-2 text-white hover:bg-[#103D2B]`}
                      >
                        {isBusy(r.id, "receptionist_send_to_ceo") ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Send className="h-3.5 w-3.5" />
                        )}
                        {isBusy(r.id, "receptionist_send_to_ceo")
                          ? "Forwarding..."
                          : "Ready for Pricing → Move to Phase 3 (Quote Approval)"}
                      </button>
                    </div>
                  </div>
                )}

                {/* ========================================================= */}
                {/* PHASE 2 ONLY: SITE ASSESSMENT FINDINGS                    */}
                {/* ========================================================= */}
                {phase === "assessment" && (canTechnician || canIntake) && (
                  <div className="border-t border-[#EEF3EF] pt-3 space-y-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-blue-900">
                      Phase 2 Action: Log On-Site Assessment Findings
                    </p>
                    <textarea
                      rows={2}
                      value={d.assessmentFindings}
                      onChange={(e) => setDraftField(r, "assessmentFindings", e.target.value)}
                      placeholder="Enter site inspection findings, crew/equipment needed, and scope notes for pricing..."
                      className="w-full border border-[#CBD6CE] px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      disabled={isBusy(r.id)}
                      onClick={() =>
                        runAction(
                          {
                            action: "technician_complete_assessment",
                            id: r.id,
                            assessmentFindings: d.assessmentFindings,
                          },
                          "Assessment completed! Moved to Phase 3: Quote Approval."
                        )
                      }
                      className={`${btnBase} bg-blue-700 px-4 py-2 text-white hover:bg-blue-800`}
                    >
                      {isBusy(r.id, "technician_complete_assessment") ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      )}
                      {isBusy(r.id, "technician_complete_assessment")
                        ? "Saving Findings..."
                        : "Complete Assessment → Move to Phase 3 (Quote Approval)"}
                    </button>
                  </div>
                )}

                {/* ========================================================= */}
                {/* PHASE 3 ONLY: QUOTE PRICING & APPROVAL                    */}
                {/* ========================================================= */}
                {phase === "approval" && canApproveQuote && (
                  <div className="border-t border-[#EEF3EF] pt-3 space-y-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-purple-900">
                      Phase 3 Action: Set Price, Approve Quote &amp; Send Client Portal Login
                    </p>
                    {r.assessment_findings && (
                      <div className="p-2.5 bg-blue-50 border border-blue-200 text-xs text-blue-950">
                        <strong>Site Assessment Findings:</strong> {r.assessment_findings}
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
                      <div>
                        <label className="block text-[10px] font-semibold text-[#68756D] mb-1">Currency</label>
                        <select
                          value={d.ceoCurrency}
                          onChange={(e) => setDraftField(r, "ceoCurrency", e.target.value)}
                          className="w-full border border-[#CBD6CE] px-2.5 py-2 text-xs bg-white"
                        >
                          <option value="USD">USD ($)</option>
                          <option value="LRD">LRD (L$)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-[#68756D] mb-1">Approved Price *</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={d.ceoPrice}
                          onChange={(e) => setDraftField(r, "ceoPrice", e.target.value)}
                          placeholder="e.g., 450.00"
                          className="w-full border border-[#CBD6CE] px-2.5 py-2 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-semibold text-[#68756D] mb-1">
                          Payment Terms &amp; Approval Notes
                        </label>
                        <input
                          type="text"
                          value={d.ceoNotes}
                          onChange={(e) => setDraftField(r, "ceoNotes", e.target.value)}
                          className="w-full border border-[#CBD6CE] px-2.5 py-2 text-xs"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={isBusy(r.id) || !d.ceoPrice}
                        onClick={() =>
                          runAction(
                            {
                              action: "ceo_set_price",
                              id: r.id,
                              ceoPrice: Number(d.ceoPrice),
                              ceoCurrency: d.ceoCurrency,
                              ceoNotes: d.ceoNotes,
                            },
                            "Quote approved! Auto-generated client login sent via Email & ready for WhatsApp."
                          )
                        }
                        className={`${btnBase} bg-[#176B3A] px-4 py-2 text-white hover:bg-[#103D2B]`}
                      >
                        {isBusy(r.id, "ceo_set_price") ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                        {isBusy(r.id, "ceo_set_price")
                          ? "Approving & Sending..."
                          : r.ceo_price !== null
                            ? "Update Approved Price & Re-Send"
                            : "Approve Quote & Send Login (Email + WhatsApp)"}
                      </button>
                      {r.ceo_price !== null && (
                        <button
                          type="button"
                          onClick={() => setPhase("payments")}
                          className={`${btnBase} border border-teal-700 bg-teal-50 px-3.5 py-2 text-teal-900 hover:bg-teal-700 hover:text-white`}
                        >
                          <CreditCard className="h-3.5 w-3.5" />
                          Go to Phase 4: Record Payment
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* ========================================================= */}
                {/* PHASE 4 ONLY: PAYMENTS & RECEIPT MANAGEMENT (WITH DELETE) */}
                {/* ========================================================= */}
                {phase === "payments" && canApproveQuote && (
                  <div className="border-t border-[#EEF3EF] pt-3 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-teal-900 flex items-center gap-1.5">
                        <CreditCard className="h-3.5 w-3.5" />
                        Phase 4 Action: Payment Confirmation &amp; Receipts
                      </p>
                      {isFullyPaid && (
                        <span className="inline-flex items-center gap-1.5 bg-emerald-100 border border-emerald-400 text-emerald-950 px-2.5 py-1 text-[11px] font-bold">
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#176B3A]" />
                          FULLY PAID — No Balance Remaining
                        </span>
                      )}
                    </div>

                    {/* Show Payment Form ONLY if balance is due (or user explicitly opens extra payment) */}
                    {(!isFullyPaid || extraPaymentOpen[r.id]) ? (
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs bg-[#F7F9F7] border border-[#DDE5DF] p-3">
                        <div>
                          <label className="block text-[10px] font-bold text-[#68756D] mb-1">
                            Amount ({r.ceo_currency}) *
                          </label>
                          <input
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={d.paymentAmount}
                            onChange={(e) => setDraftField(r, "paymentAmount", e.target.value)}
                            placeholder={`Balance: ${balanceDue.toFixed(2)}`}
                            className="w-full border border-[#CBD6CE] bg-white px-2.5 py-2 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-[#68756D] mb-1">Method</label>
                          <select
                            value={d.paymentMethod}
                            onChange={(e) => setDraftField(r, "paymentMethod", e.target.value)}
                            className="w-full border border-[#CBD6CE] bg-white px-2.5 py-2 text-xs"
                          >
                            <option>Mobile Money (Lonestar / Orange)</option>
                            <option>Bank Transfer</option>
                            <option>Cash</option>
                            <option>Check</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-[#68756D] mb-1">Reference #</label>
                          <input
                            type="text"
                            value={d.paymentReference}
                            onChange={(e) => setDraftField(r, "paymentReference", e.target.value)}
                            placeholder="Txn / Receipt Ref"
                            className="w-full border border-[#CBD6CE] bg-white px-2.5 py-2 text-xs"
                          />
                        </div>
                        <div className="flex items-end">
                          <button
                            type="button"
                            disabled={isBusy(r.id) || !d.paymentAmount || Number(d.paymentAmount) <= 0}
                            onClick={() =>
                              runAction(
                                {
                                  action: "record_payment",
                                  id: r.id,
                                  paymentAmount: Number(d.paymentAmount),
                                  paymentCurrency: r.ceo_currency === "LRD" ? "LRD" : "USD",
                                  paymentMethod: d.paymentMethod,
                                  paymentReference: d.paymentReference,
                                },
                                `Payment of ${r.ceo_currency} ${Number(d.paymentAmount).toFixed(2)} confirmed & receipt sent!`
                              )
                            }
                            className={`${btnBase} w-full bg-teal-700 px-3.5 py-2 text-white hover:bg-teal-800`}
                          >
                            {isBusy(r.id, "record_payment") ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <CreditCard className="h-3.5 w-3.5" />
                            )}
                            {isBusy(r.id, "record_payment") ? "Recording..." : "Confirm Payment"}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2 bg-emerald-50 border border-emerald-300 px-3.5 py-2.5 text-xs">
                        <span className="text-emerald-950 font-medium">
                          This quotation is <strong>100% paid</strong>. Payment entry is locked to prevent duplicate payments.
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setPhase("execution")}
                            className={`${btnBase} bg-[#176B3A] px-3 py-1.5 text-white hover:bg-[#103D2B]`}
                          >
                            Go to Phase 5: Field Work Execution
                          </button>
                          <button
                            type="button"
                            onClick={() => setExtraPaymentOpen((prev) => ({ ...prev, [r.id]: true }))}
                            className="text-[11px] font-semibold text-[#103D2B] underline cursor-pointer"
                          >
                            + Add Extra Payment
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Confirmed Receipts List with 2-Step DELETE Button */}
                    {reqPayments.length > 0 && (
                      <div className="border border-[#DDE5DF] bg-white divide-y divide-[#EEF3EF] text-xs">
                        <div className="bg-[#F5F8F4] px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-[#103D2B]">
                          Confirmed Payment Receipts ({reqPayments.length})
                        </div>
                        {reqPayments.map((p) => (
                          <div key={p.id} className="px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="font-mono font-bold text-[#176B3A]">{p.receipt_number}</span>
                              <span className="mx-1.5 font-bold text-[#103D2B]">
                                {p.currency} {Number(p.amount).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                              </span>
                              <span className="text-[#68756D]">
                                via {p.payment_method} • {p.payment_date}
                                {p.reference_code ? ` • Ref: ${p.reference_code}` : ""}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <a
                                href={`/api/reports/pdf?type=receipt&paymentId=${p.id}`}
                                className={`${btnBase} border border-[#103D2B] bg-white px-2.5 py-1 text-[11px] text-[#103D2B] hover:bg-[#103D2B] hover:text-white`}
                              >
                                <Printer className="h-3 w-3" />
                                Print Receipt PDF
                              </a>
                              {confirmDeletePayId === p.id ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={isBusy(r.id)}
                                    onClick={() =>
                                      runAction(
                                        { action: "delete_payment", id: r.id, paymentId: p.id },
                                        `Deleted receipt ${p.receipt_number} (${p.currency} ${Number(p.amount).toFixed(2)}). Balance recalculated.`,
                                        r.id
                                      )
                                    }
                                    className={`${btnBase} bg-red-600 px-2.5 py-1 text-[11px] text-white hover:bg-red-700`}
                                  >
                                    {isBusy(r.id, "delete_payment") ? (
                                      <Loader2 className="h-3 w-3 animate-spin" />
                                    ) : (
                                      <Trash2 className="h-3 w-3" />
                                    )}
                                    {isBusy(r.id, "delete_payment") ? "Deleting..." : "Yes, Delete"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeletePayId(null)}
                                    className="px-2 py-1 text-[11px] border border-[#CBD6CE] text-[#526058] cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeletePayId(p.id)}
                                  className={`${btnBase} border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] text-red-700 hover:bg-red-600 hover:text-white`}
                                >
                                  <Trash2 className="h-3 w-3" />
                                  Delete Payment
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* ========================================================= */}
                {/* PHASE 5 ONLY: POST-PAYMENT FIELD WORK EXECUTION           */}
                {/* ========================================================= */}
                {phase === "execution" && (canTechnician || canIntake) && (
                  <div className="border-t border-[#EEF3EF] pt-3 space-y-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-blue-900">
                      Phase 5 Action: Schedule Crew &amp; Track Live Work Progress
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                      <div>
                        <label className="block text-[10px] font-bold text-[#68756D] mb-1">Assigned Crew</label>
                        <input
                          type="text"
                          value={d.assignedTeam}
                          onChange={(e) => setDraftField(r, "assignedTeam", e.target.value)}
                          placeholder="Crew / Supervisor"
                          className="w-full border border-[#CBD6CE] px-2.5 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-[#68756D] mb-1">Scheduled Date</label>
                        <input
                          type="date"
                          value={d.scheduledWorkDate}
                          onChange={(e) => setDraftField(r, "scheduledWorkDate", e.target.value)}
                          className="w-full border border-[#CBD6CE] px-2.5 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-[#68756D] mb-1">Work Progress (%)</label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={d.workProgress}
                          onChange={(e) => setDraftField(r, "workProgress", e.target.value)}
                          className="w-full border border-[#CBD6CE] px-2.5 py-2 text-xs"
                        />
                      </div>
                    </div>
                    <textarea
                      rows={2}
                      value={d.assessmentFindings}
                      onChange={(e) => setDraftField(r, "assessmentFindings", e.target.value)}
                      placeholder="Enter field update or completion notes (visible live to the client in their portal)..."
                      className="w-full border border-[#CBD6CE] px-3 py-2 text-xs"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={isBusy(r.id)}
                        onClick={() =>
                          runAction(
                            {
                              action: "schedule_work",
                              id: r.id,
                              assignedTeam: d.assignedTeam,
                              scheduledWorkDate: d.scheduledWorkDate,
                              receptionistNotes: d.assessmentFindings,
                            },
                            "Work scheduled and client notified!"
                          )
                        }
                        className={`${btnBase} bg-blue-700 px-3.5 py-2 text-white hover:bg-blue-800`}
                      >
                        {isBusy(r.id, "schedule_work") ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Calendar className="h-3.5 w-3.5" />
                        )}
                        {isBusy(r.id, "schedule_work") ? "Scheduling..." : "1. Schedule Work"}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy(r.id)}
                        onClick={() =>
                          runAction(
                            {
                              action: "technician_start_job",
                              id: r.id,
                              assessmentFindings: d.assessmentFindings,
                            },
                            "Field work started! Client portal updated."
                          )
                        }
                        className={`${btnBase} border border-[#176B3A] bg-white px-3.5 py-2 text-[#176B3A] hover:bg-[#F5F8F4]`}
                      >
                        {isBusy(r.id, "technician_start_job") && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        {isBusy(r.id, "technician_start_job") ? "Starting..." : "2. Start Work"}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy(r.id)}
                        onClick={() =>
                          runAction(
                            {
                              action: "update_work_progress",
                              id: r.id,
                              workProgress: Number(d.workProgress || 50),
                              assessmentFindings: d.assessmentFindings,
                            },
                            `Work progress updated to ${d.workProgress}%!`
                          )
                        }
                        className={`${btnBase} bg-[#103D2B] px-3.5 py-2 text-white hover:bg-[#176B3A]`}
                      >
                        {isBusy(r.id, "update_work_progress") ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Activity className="h-3.5 w-3.5" />
                        )}
                        {isBusy(r.id, "update_work_progress")
                          ? "Updating..."
                          : `3. Update Progress (${d.workProgress}%)`}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy(r.id)}
                        onClick={() =>
                          runAction(
                            {
                              action: "technician_complete_job",
                              id: r.id,
                              assessmentFindings: d.assessmentFindings,
                            },
                            "Job marked 100% Completed! Moved to Phase 6: Completed Jobs."
                          )
                        }
                        className={`${btnBase} bg-[#176B3A] px-3.5 py-2 text-white hover:bg-[#103D2B]`}
                      >
                        {isBusy(r.id, "technician_complete_job") ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                        {isBusy(r.id, "technician_complete_job")
                          ? "Completing..."
                          : "4. Mark Completed (100%)"}
                      </button>
                    </div>
                  </div>
                )}

                {/* STAGE FOLLOW-UP MESSAGE BOX (Not needed on archived completed jobs unless desired) */}
                {phase !== "completed" && (
                  <div className="border-t border-[#EEF3EF] pt-3 flex flex-col sm:flex-row gap-2 text-xs">
                    <input
                      type="text"
                      value={d.followupMessage}
                      onChange={(e) => setDraftField(r, "followupMessage", e.target.value)}
                      placeholder="Send a quick stage follow-up message to the client (Email + WhatsApp)..."
                      className="flex-1 border border-[#CBD6CE] px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      disabled={isBusy(r.id) || !d.followupMessage.trim()}
                      onClick={() => {
                        const msg = d.followupMessage.trim();
                        setDraftField(r, "followupMessage", "");
                        runAction(
                          { action: "send_followup", id: r.id, followupMessage: msg },
                          "Follow-up sent to client!"
                        );
                      }}
                      className={`${btnBase} border border-[#176B3A] bg-[#F5F8F4] px-3.5 py-2 text-[#103D2B] hover:bg-[#176B3A] hover:text-white shrink-0`}
                    >
                      {isBusy(r.id, "send_followup") ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                      {isBusy(r.id, "send_followup") ? "Sending..." : "Send Follow-Up"}
                    </button>
                  </div>
                )}

                {/* Stage-by-Stage Audit Trail */}
                {reqHistory.length > 0 && (
                  <div className="border-t border-[#EEF3EF] pt-2.5 text-[11px] text-[#68756D] space-y-1">
                    <p className="font-bold uppercase tracking-wider text-[10px] text-[#4C5C53]">
                      Stage-by-Stage Activity Trail
                    </p>
                    {reqHistory.map((ev) => (
                      <p key={ev.id}>
                        <span className="font-semibold text-[#103D2B]">{ev.action}</span> —{" "}
                        {ev.actor_name} ({ev.actor_role})
                        {ev.note ? `: ${ev.note}` : ""}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
