"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  ClipboardList,
  Wrench,
  DollarSign,
  MessageSquare,
  Briefcase,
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

interface ContactMsg {
  id: number;
  full_name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  status: string;
  handled_by: string | null;
  created_at: string;
}

interface JobApp {
  id: number;
  job_title: string;
  full_name: string;
  email: string;
  phone: string;
  location: string | null;
  cover_note: string | null;
  cv_file_name: string | null;
  status: string;
  created_at: string;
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
  const canReceptionist =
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
  const canMessages = isSuper || permissions.includes("messages.manage");
  const canCareers = isSuper || permissions.includes("careers.manage");

  const defaultQueue =
    roleSlug === "ceo"
      ? "ceo"
      : roleSlug === "technician"
        ? "technician"
        : "receptionist";

  const [queue, setQueue] = useState<
    "receptionist" | "technician" | "ceo" | "tracking" | "messages" | "careers"
  >(defaultQueue);
  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState<WorkflowRequest[]>([]);
  const [history, setHistory] = useState<HistoryEvent[]>([]);
  const [payments, setPayments] = useState<CloudPaymentItem[]>([]);
  const [messages, setMessages] = useState<ContactMsg[]>([]);
  const [applications, setApplications] = useState<JobApp[]>([]);
  const [technicians, setTechnicians] = useState<TechUser[]>([]);
  const [receipts, setReceipts] = useState<Record<number, DispatchReceipt>>({});
  const [counts, setCounts] = useState({
    receptionistQueue: 0,
    technicianQueue: 0,
    ceoQueue: 0,
    activeWorkQueue: 0,
    contactMessages: 0,
    jobApplications: 0,
  });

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
  const [busyId, setBusyId] = useState<number | null>(null);

  const loadWorkflow = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/workflow");
      if (res.ok) {
        const data = await res.json();
        setRequests(data.requests || []);
        setHistory(data.history || []);
        setPayments(data.payments || []);
        setMessages(data.contactMessages || []);
        setApplications(data.jobApplications || []);
        setTechnicians(data.technicians || []);
        if (data.counts) setCounts(data.counts);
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
        paymentAmount: balance > 0 ? String(balance) : r.ceo_price ? String(r.ceo_price) : "",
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

  async function runAction(payload: Record<string, unknown>, successMsg: string) {
    const reqId = Number(payload.id);
    setBusyId(reqId);
    try {
      const res = await fetch("/api/workflow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error || "Action failed.");
      } else {
        onToast(successMsg);
        if (data.credentials || data.delivery) {
          setReceipts((prev) => ({
            ...prev,
            [reqId]: {
              credentials: data.credentials || prev[reqId]?.credentials,
              delivery: data.delivery || prev[reqId]?.delivery,
            },
          }));
        }
        await loadWorkflow();
      }
    } finally {
      setBusyId(null);
    }
  }

  function copyText(text: string, label: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => onToast(`${label} copied to clipboard.`));
    }
  }

  const stageBadge = (stage: string) => {
    if (stage === "Pending Receptionist Review") return "bg-amber-100 text-amber-900 border-amber-300";
    if (stage === "Assessment Assigned") return "bg-blue-100 text-blue-900 border-blue-300";
    if (stage === "Approved for Technicians & CEO Pricing" || stage === "Pending CEO Pricing") {
      return "bg-purple-100 text-purple-900 border-purple-300";
    }
    if (stage === "Priced & Quotation Sent" || stage === "Quote Accepted") {
      return "bg-emerald-100 text-emerald-900 border-emerald-300";
    }
    if (stage === "Payment Confirmed" || stage === "Work Scheduled" || stage === "In Field Execution") {
      return "bg-teal-100 text-teal-900 border-teal-300";
    }
    if (stage === "Completed") return "bg-[#176B3A] text-white border-[#176B3A]";
    return "bg-gray-100 text-gray-800 border-gray-300";
  };

  const filteredRequests = requests.filter((r) => {
    if (queue === "receptionist") return true;
    if (queue === "technician") {
      return (
        r.tech_visible ||
        r.workflow_stage === "Assessment Assigned" ||
        r.workflow_stage === "Approved for Technicians & CEO Pricing" ||
        r.workflow_stage === "Priced & Quotation Sent" ||
        r.workflow_stage === "Quote Accepted" ||
        r.workflow_stage === "Payment Confirmed" ||
        r.workflow_stage === "Work Scheduled" ||
        r.workflow_stage === "In Field Execution" ||
        r.workflow_stage === "Completed"
      );
    }
    if (queue === "ceo") {
      return true;
    }
    if (queue === "tracking") {
      return (
        r.ceo_price !== null ||
        r.payment_status === "Paid" ||
        r.payment_status === "Partial" ||
        r.workflow_stage === "Payment Confirmed" ||
        r.workflow_stage === "Work Scheduled" ||
        r.workflow_stage === "In Field Execution" ||
        r.workflow_stage === "Completed"
      );
    }
    return false;
  });

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-white border border-[#DDE5DF] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-base font-bold text-[#103D2B]">
            Quote Intake, Approval, Auto-Login Delivery &amp; Post-Payment Work Tracking
          </h2>
          <p className="text-xs text-[#68756D] mt-0.5">
            Every quote request arrives here live. Approve quotes to auto-generate Client Portal logins and send via Email &amp; WhatsApp, confirm payments, and track work stage by stage.
          </p>
        </div>
        <button
          type="button"
          onClick={loadWorkflow}
          className="inline-flex items-center justify-center gap-1.5 border border-[#176B3A] bg-[#F5F8F4] px-3.5 py-2 text-xs font-semibold text-[#103D2B] hover:bg-[#176B3A] hover:text-white shrink-0"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh Inbox
        </button>
      </div>

      {/* Role Queue Tabs */}
      <div className="flex flex-nowrap sm:flex-wrap overflow-x-auto no-scrollbar gap-2 -mx-4 px-4 sm:mx-0 sm:px-0 pb-1">
        {canReceptionist && (
          <button
            type="button"
            onClick={() => setQueue("receptionist")}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border whitespace-nowrap shrink-0 ${
              queue === "receptionist"
                ? "bg-[#103D2B] text-white border-[#103D2B]"
                : "bg-white text-[#202B25] border-[#DDE5DF] hover:border-[#176B3A]"
            }`}
          >
            <ClipboardList className="h-3.5 w-3.5" />
            <span>Incoming Quotes &amp; Intake</span>
            <span className="rounded-full bg-[#65A844] text-white px-1.5 py-0.5 text-[10px]">
              {counts.receptionistQueue}
            </span>
          </button>
        )}

        {canApproveQuote && (
          <button
            type="button"
            onClick={() => setQueue("ceo")}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border whitespace-nowrap shrink-0 ${
              queue === "ceo"
                ? "bg-[#103D2B] text-white border-[#103D2B]"
                : "bg-white text-[#202B25] border-[#DDE5DF] hover:border-[#176B3A]"
            }`}
          >
            <DollarSign className="h-3.5 w-3.5" />
            <span>Quote Approvals &amp; Pricing</span>
            <span className="rounded-full bg-purple-700 text-white px-1.5 py-0.5 text-[10px]">
              {counts.ceoQueue}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setQueue("tracking")}
          className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border whitespace-nowrap shrink-0 ${
            queue === "tracking"
              ? "bg-[#103D2B] text-white border-[#103D2B]"
              : "bg-white text-[#202B25] border-[#DDE5DF] hover:border-[#176B3A]"
          }`}
        >
          <Activity className="h-3.5 w-3.5" />
          <span>Payments &amp; Work Tracking</span>
          <span className="rounded-full bg-teal-700 text-white px-1.5 py-0.5 text-[10px]">
            {counts.activeWorkQueue}
          </span>
        </button>

        {canTechnician && (
          <button
            type="button"
            onClick={() => setQueue("technician")}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border whitespace-nowrap shrink-0 ${
              queue === "technician"
                ? "bg-[#103D2B] text-white border-[#103D2B]"
                : "bg-white text-[#202B25] border-[#DDE5DF] hover:border-[#176B3A]"
            }`}
          >
            <Wrench className="h-3.5 w-3.5" />
            <span>Field Technicians</span>
            <span className="rounded-full bg-blue-600 text-white px-1.5 py-0.5 text-[10px]">
              {counts.technicianQueue}
            </span>
          </button>
        )}

        {canMessages && (
          <button
            type="button"
            onClick={() => setQueue("messages")}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border whitespace-nowrap shrink-0 ${
              queue === "messages"
                ? "bg-[#103D2B] text-white border-[#103D2B]"
                : "bg-white text-[#202B25] border-[#DDE5DF] hover:border-[#176B3A]"
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>Contact Messages</span>
            <span className="rounded-full bg-[#176B3A] text-white px-1.5 py-0.5 text-[10px]">
              {counts.contactMessages}
            </span>
          </button>
        )}

        {canCareers && (
          <button
            type="button"
            onClick={() => setQueue("careers")}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border whitespace-nowrap shrink-0 ${
              queue === "careers"
                ? "bg-[#103D2B] text-white border-[#103D2B]"
                : "bg-white text-[#202B25] border-[#DDE5DF] hover:border-[#176B3A]"
            }`}
          >
            <Briefcase className="h-3.5 w-3.5" />
            <span>Career Applications</span>
            <span className="rounded-full bg-[#176B3A] text-white px-1.5 py-0.5 text-[10px]">
              {counts.jobApplications}
            </span>
          </button>
        )}
      </div>

      {/* SERVICE / QUOTATION / TRACKING QUEUES */}
      {(queue === "receptionist" || queue === "technician" || queue === "ceo" || queue === "tracking") && (
        <div className="space-y-4">
          {filteredRequests.length === 0 ? (
            <div className="bg-white border border-[#DDE5DF] p-8 text-center text-xs text-[#68756D]">
              No requests currently in this queue. When a visitor submits a Quote Request on the website, it will appear here immediately.
            </div>
          ) : (
            filteredRequests.map((r) => {
              const d = getDraft(r);
              const reqHistory = history.filter((h) => h.request_id === r.id).slice(0, 6);
              const reqPayments = payments.filter((p) => p.request_id === r.id);
              const receipt = receipts[r.id];
              const balanceDue = Math.max(0, Number(r.ceo_price || 0) - Number(r.amount_paid || 0));

              return (
                <div key={r.id} className="bg-white border border-[#DDE5DF] p-4 sm:p-5 space-y-4">
                  {/* Top Row */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 border-b border-[#EEF3EF] pb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#176B3A]">
                          {r.reference_number}
                        </span>
                        {r.quotation_number && (
                          <span className="font-mono text-[10px] font-bold px-2 py-0.5 bg-emerald-50 border border-emerald-300 text-emerald-900">
                            {r.quotation_number}
                          </span>
                        )}
                        <span className={`text-[10px] font-bold px-2 py-0.5 border ${stageBadge(r.workflow_stage)}`}>
                          {r.workflow_stage}
                        </span>
                        {r.payment_status && r.payment_status !== "Unpaid" && (
                          <span className="text-[10px] font-bold px-2 py-0.5 bg-[#176B3A] text-white">
                            Payment: {r.payment_status}
                          </span>
                        )}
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
                        <p className="text-[10px] uppercase text-[#68756D]">Email &amp; Portal Login</p>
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

                  {/* Pricing & Payment Summary Row */}
                  {r.ceo_price !== null && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                      <div className="p-3 bg-emerald-50 border border-emerald-300">
                        <p className="font-bold text-emerald-900 text-[10px] uppercase">
                          Approved Quote {r.quotation_number ? `(${r.quotation_number})` : ""}
                        </p>
                        <p className="mt-0.5 text-base font-extrabold text-[#176B3A]">
                          {r.ceo_currency}{" "}
                          {Number(r.ceo_price).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                        </p>
                        {r.ceo_notes && <p className="text-[11px] text-emerald-900 mt-0.5">{r.ceo_notes}</p>}
                      </div>
                      <div className="p-3 bg-[#F5F8F4] border border-[#DDE5DF]">
                        <p className="font-bold text-[#103D2B] text-[10px] uppercase">Payment Status</p>
                        <p className="mt-0.5 text-base font-extrabold text-[#103D2B]">
                          {r.payment_status || "Unpaid"}
                        </p>
                        <p className="text-[11px] text-[#526058]">
                          Paid: {r.ceo_currency} {Number(r.amount_paid || 0).toFixed(2)} • Balance:{" "}
                          {r.ceo_currency} {balanceDue.toFixed(2)}
                        </p>
                      </div>
                      <div className="p-3 bg-blue-50/70 border border-blue-200">
                        <p className="font-bold text-blue-900 text-[10px] uppercase">Delivery &amp; Portal Status</p>
                        <p className="mt-0.5 text-xs font-semibold text-blue-950">
                          {r.portal_user_created ? `Portal Active (${r.portal_email})` : "Portal Pending Approval"}
                        </p>
                        {r.delivery_summary && (
                          <p className="text-[11px] text-blue-900 mt-0.5">{r.delivery_summary}</p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* AUTO-GENERATED CREDENTIALS & INSTANT EMAIL/WHATSAPP DELIVERY PANEL */}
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
                              {receipt.credentials.password || "(Existing account password kept)"}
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
                            className="inline-flex items-center gap-1.5 bg-[#25D366] text-white px-3.5 py-2 text-xs font-bold hover:bg-[#1da851]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Send Quote &amp; Login on WhatsApp Now
                          </a>
                        )}
                        {receipt.delivery?.whatsappMessage && (
                          <button
                            type="button"
                            onClick={() => copyText(receipt.delivery!.whatsappMessage!, "Quote & login message")}
                            className="inline-flex items-center gap-1.5 border border-[#103D2B] bg-white px-3 py-2 text-xs font-semibold text-[#103D2B] hover:bg-[#103D2B] hover:text-white"
                          >
                            <Copy className="h-3.5 w-3.5" />
                            Copy Full Message &amp; Login Details
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* QUOTE APPROVAL & AUTO-SEND (Available in Intake & CEO Approvals queues for any authorized worker) */}
                  {(queue === "ceo" || queue === "receptionist") && canApproveQuote && (
                    <div className="border-t border-[#EEF3EF] pt-3 space-y-3">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-purple-900">
                        Approve Quote &amp; Auto-Send Login Details (Email + WhatsApp)
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
                        <div>
                          <label className="block text-[10px] font-semibold text-[#68756D] mb-1">
                            Currency
                          </label>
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
                          <label className="block text-[10px] font-semibold text-[#68756D] mb-1">
                            Approved Quote Price *
                          </label>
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
                          disabled={busyId === r.id || !d.ceoPrice}
                          onClick={() =>
                            runAction(
                              {
                                action: "ceo_set_price",
                                id: r.id,
                                ceoPrice: Number(d.ceoPrice),
                                ceoCurrency: d.ceoCurrency,
                                ceoNotes: d.ceoNotes,
                              },
                              "Quote approved! Client portal login generated and dispatched."
                            )
                          }
                          className="inline-flex items-center gap-1.5 bg-[#176B3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#103D2B] disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approve Quote &amp; Send Login (Email + WhatsApp)
                        </button>
                        {r.portal_user_created && (
                          <button
                            type="button"
                            disabled={busyId === r.id || !d.ceoPrice}
                            onClick={() =>
                              runAction(
                                {
                                  action: "ceo_set_price",
                                  id: r.id,
                                  ceoPrice: Number(d.ceoPrice),
                                  ceoCurrency: d.ceoCurrency,
                                  ceoNotes: d.ceoNotes,
                                  resetPortalPassword: true,
                                },
                                "Quote re-sent with a fresh auto-generated portal password!"
                              )
                            }
                            className="inline-flex items-center gap-1.5 border border-[#103D2B] bg-white px-3.5 py-2 text-xs font-semibold text-[#103D2B] hover:bg-[#F5F8F4] disabled:opacity-50"
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                            Re-Send Quote with New Password
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* RECEPTIONIST ROUTING CONTROLS */}
                  {queue === "receptionist" && canReceptionist && (
                    <div className="border-t border-[#EEF3EF] pt-3 space-y-3">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#103D2B]">
                        Optional: Route for Site Assessment First
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                        <input
                          type="text"
                          value={d.assignedTeam}
                          onChange={(e) => setDraftField(r, "assignedTeam", e.target.value)}
                          placeholder="Assign Technician / Field Team"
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
                          placeholder="Notes for Technician / CEO..."
                          className="w-full border border-[#CBD6CE] px-2.5 py-2 text-xs"
                        />
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() =>
                            runAction(
                              {
                                action: "receptionist_assign_assessment",
                                id: r.id,
                                assignedTeam: d.assignedTeam,
                                assessmentDate: d.assessmentDate,
                                receptionistNotes: d.receptionistNotes,
                              },
                              "Assigned to Field Team for Site Assessment!"
                            )
                          }
                          className="inline-flex items-center gap-1.5 bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                        >
                          <Wrench className="h-3.5 w-3.5" />
                          Assign Site Assessment
                        </button>
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() =>
                            runAction(
                              {
                                action: "receptionist_send_to_ceo",
                                id: r.id,
                                receptionistNotes: d.receptionistNotes,
                              },
                              "Forwarded to CEO for pricing!"
                            )
                          }
                          className="inline-flex items-center gap-1.5 border border-[#103D2B] bg-white px-3.5 py-2 text-xs font-semibold text-[#103D2B] hover:bg-[#F5F8F4] disabled:opacity-50"
                        >
                          <Send className="h-3.5 w-3.5" />
                          Forward to CEO
                        </button>
                      </div>
                    </div>
                  )}

                  {/* RECORD PAYMENT (Available in Tracking & CEO queues once quoted) */}
                  {(queue === "tracking" || queue === "ceo") && canApproveQuote && r.ceo_price !== null && (
                    <div className="border-t border-[#EEF3EF] pt-3 space-y-3">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-teal-900 flex items-center gap-1.5">
                        <CreditCard className="h-3.5 w-3.5" />
                        Confirm Client Payment &amp; Unlock Post-Payment Work Tracking
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={d.paymentAmount}
                          onChange={(e) => setDraftField(r, "paymentAmount", e.target.value)}
                          placeholder="Amount Paid"
                          className="w-full border border-[#CBD6CE] px-2.5 py-2 text-xs"
                        />
                        <select
                          value={d.paymentMethod}
                          onChange={(e) => setDraftField(r, "paymentMethod", e.target.value)}
                          className="w-full border border-[#CBD6CE] px-2.5 py-2 text-xs bg-white"
                        >
                          <option>Mobile Money (Lonestar / Orange)</option>
                          <option>Bank Transfer</option>
                          <option>Cash</option>
                          <option>Check</option>
                        </select>
                        <input
                          type="text"
                          value={d.paymentReference}
                          onChange={(e) => setDraftField(r, "paymentReference", e.target.value)}
                          placeholder="Receipt / Transaction Ref"
                          className="w-full border border-[#CBD6CE] px-2.5 py-2 text-xs"
                        />
                        <button
                          type="button"
                          disabled={busyId === r.id || !d.paymentAmount}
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
                              "Payment confirmed and receipt sent to client!"
                            )
                          }
                          className="inline-flex items-center justify-center gap-1.5 bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
                        >
                          <CreditCard className="h-3.5 w-3.5" />
                          Confirm Payment
                        </button>
                      </div>
                      {reqPayments.length > 0 && (
                        <div className="bg-[#F7F9F7] border border-[#DDE5DF] p-2.5 text-[11px] space-y-1">
                          <p className="font-bold text-[#103D2B] uppercase text-[10px]">Confirmed Receipts</p>
                          {reqPayments.map((p) => (
                            <p key={p.id} className="text-[#202B25]">
                              <span className="font-mono font-bold text-[#176B3A]">{p.receipt_number}</span> —{" "}
                              {p.currency} {Number(p.amount).toFixed(2)} via {p.payment_method} ({p.payment_date})
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* POST-PAYMENT WORK TRACKING & TECHNICIAN CONTROLS */}
                  {(queue === "tracking" || queue === "technician") && canTechnician && (
                    <div className="border-t border-[#EEF3EF] pt-3 space-y-3">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-blue-900">
                        Field Assessment &amp; Post-Payment Work Progress Tracking
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                        <input
                          type="text"
                          value={d.assignedTeam}
                          onChange={(e) => setDraftField(r, "assignedTeam", e.target.value)}
                          placeholder="Assigned Crew / Supervisor"
                          className="w-full border border-[#CBD6CE] px-2.5 py-2 text-xs"
                        />
                        <input
                          type="date"
                          value={d.scheduledWorkDate}
                          onChange={(e) => setDraftField(r, "scheduledWorkDate", e.target.value)}
                          className="w-full border border-[#CBD6CE] px-2.5 py-2 text-xs"
                        />
                        <div className="flex items-center gap-2">
                          <label className="text-[10px] font-bold text-[#68756D] shrink-0">Progress %:</label>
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
                        placeholder="Enter field update, assessment findings, or work progress notes (visible to client in portal)..."
                        className="w-full border border-[#CBD6CE] px-3 py-2 text-xs"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busyId === r.id}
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
                          className="inline-flex items-center gap-1.5 bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                        >
                          <Calendar className="h-3.5 w-3.5" />
                          Schedule Work
                        </button>
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() =>
                            runAction(
                              {
                                action: "technician_start_job",
                                id: r.id,
                                assessmentFindings: d.assessmentFindings,
                              },
                              "Field execution started and client notified!"
                            )
                          }
                          className="inline-flex items-center gap-1.5 border border-[#176B3A] bg-white px-3 py-2 text-xs font-semibold text-[#176B3A] hover:bg-[#F5F8F4]"
                        >
                          Start Work
                        </button>
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() =>
                            runAction(
                              {
                                action: "update_work_progress",
                                id: r.id,
                                workProgress: Number(d.workProgress || 50),
                                assessmentFindings: d.assessmentFindings,
                              },
                              `Work progress updated to ${d.workProgress}% and client notified!`
                            )
                          }
                          className="inline-flex items-center gap-1.5 bg-[#103D2B] px-3 py-2 text-xs font-semibold text-white hover:bg-[#176B3A]"
                        >
                          <Activity className="h-3.5 w-3.5" />
                          Update Progress ({d.workProgress}%)
                        </button>
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() =>
                            runAction(
                              {
                                action: "technician_complete_job",
                                id: r.id,
                                assessmentFindings: d.assessmentFindings,
                              },
                              "Work marked 100% Completed and client notified!"
                            )
                          }
                          className="inline-flex items-center gap-1.5 bg-[#176B3A] px-3 py-2 text-xs font-semibold text-white hover:bg-[#103D2B]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Mark Completed (100%)
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STAGE FOLLOW-UP MESSAGE BOX */}
                  <div className="border-t border-[#EEF3EF] pt-3 flex flex-col sm:flex-row gap-2 text-xs">
                    <input
                      type="text"
                      value={d.followupMessage}
                      onChange={(e) => setDraftField(r, "followupMessage", e.target.value)}
                      placeholder="Send a quick stage follow-up update to the client (Email + WhatsApp)..."
                      className="flex-1 border border-[#CBD6CE] px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      disabled={busyId === r.id || !d.followupMessage.trim()}
                      onClick={() => {
                        const msg = d.followupMessage.trim();
                        setDraftField(r, "followupMessage", "");
                        runAction(
                          { action: "send_followup", id: r.id, followupMessage: msg },
                          "Follow-up sent to client!"
                        );
                      }}
                      className="inline-flex items-center justify-center gap-1.5 border border-[#176B3A] bg-[#F5F8F4] px-3.5 py-2 text-xs font-semibold text-[#103D2B] hover:bg-[#176B3A] hover:text-white disabled:opacity-50 shrink-0"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Send Follow-Up
                    </button>
                  </div>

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
      )}

      {/* CONTACT MESSAGES QUEUE */}
      {queue === "messages" && canMessages && (
        <div className="space-y-3">
          {messages.length === 0 ? (
            <div className="bg-white border border-[#DDE5DF] p-8 text-center text-xs text-[#68756D]">
              No contact messages yet.
            </div>
          ) : (
            messages.map((m) => (
              <div key={m.id} className="bg-white border border-[#DDE5DF] p-4 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-heading text-sm font-bold text-[#103D2B]">{m.subject}</p>
                    <p className="text-[#68756D]">
                      {m.full_name} • {m.phone || "No phone"} • {m.email}
                    </p>
                  </div>
                  <span className="px-2.5 py-0.5 text-[10px] font-bold bg-[#F5F8F4] border border-[#DDE5DF] text-[#176B3A]">
                    {m.status}
                  </span>
                </div>
                <p className="text-[#202B25] leading-relaxed">{m.message}</p>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      runAction(
                        { action: "update_contact_status", id: m.id, status: "Reviewed" },
                        "Message marked as Reviewed."
                      )
                    }
                    className="border border-[#176B3A] px-3 py-1 text-[11px] font-semibold text-[#176B3A] hover:bg-[#176B3A] hover:text-white"
                  >
                    Mark Reviewed
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      runAction(
                        { action: "update_contact_status", id: m.id, status: "Resolved" },
                        "Message marked as Resolved."
                      )
                    }
                    className="bg-[#103D2B] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#176B3A]"
                  >
                    Mark Resolved
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* CAREER APPLICATIONS QUEUE */}
      {queue === "careers" && canCareers && (
        <div className="space-y-3">
          {applications.length === 0 ? (
            <div className="bg-white border border-[#DDE5DF] p-8 text-center text-xs text-[#68756D]">
              No career applications submitted yet.
            </div>
          ) : (
            applications.map((a) => (
              <div key={a.id} className="bg-white border border-[#DDE5DF] p-4 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-heading text-sm font-bold text-[#103D2B]">
                      {a.job_title} — {a.full_name}
                    </p>
                    <p className="text-[#68756D]">
                      {a.phone} • {a.email} {a.location ? `• ${a.location}` : ""}
                    </p>
                  </div>
                  <span className="px-2.5 py-0.5 text-[10px] font-bold bg-[#F5F8F4] border border-[#DDE5DF] text-[#176B3A]">
                    {a.status}
                  </span>
                </div>
                {a.cover_note && <p className="text-[#202B25]">{a.cover_note}</p>}
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      runAction(
                        { action: "update_career_status", id: a.id, status: "Shortlisted" },
                        "Applicant shortlisted."
                      )
                    }
                    className="bg-[#176B3A] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#103D2B]"
                  >
                    Shortlist
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      runAction(
                        { action: "update_career_status", id: a.id, status: "Reviewed" },
                        "Applicant marked Reviewed."
                      )
                    }
                    className="border border-[#103D2B] px-3 py-1 text-[11px] font-semibold text-[#103D2B]"
                  >
                    Mark Reviewed
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
