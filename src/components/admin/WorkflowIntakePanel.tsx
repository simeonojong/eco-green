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
} from "lucide-react";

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
  created_at: string;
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
  const canReceptionist = isSuper || roleSlug === "receptionist" || permissions.includes("workflow.receptionist") || permissions.includes("inquiries.manage");
  const canTechnician = isSuper || roleSlug === "technician" || permissions.includes("workflow.technician") || permissions.includes("appointments.manage");
  const canCeo = isSuper || roleSlug === "ceo" || permissions.includes("workflow.ceo") || permissions.includes("quotations.manage");
  const canMessages = isSuper || permissions.includes("messages.manage");
  const canCareers = isSuper || permissions.includes("careers.manage");

  const defaultQueue =
    roleSlug === "ceo"
      ? "ceo"
      : roleSlug === "technician"
        ? "technician"
        : "receptionist";

  const [queue, setQueue] = useState<"receptionist" | "technician" | "ceo" | "messages" | "careers">(defaultQueue);
  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState<WorkflowRequest[]>([]);
  const [history, setHistory] = useState<HistoryEvent[]>([]);
  const [messages, setMessages] = useState<ContactMsg[]>([]);
  const [applications, setApplications] = useState<JobApp[]>([]);
  const [technicians, setTechnicians] = useState<TechUser[]>([]);
  const [counts, setCounts] = useState({
    receptionistQueue: 0,
    technicianQueue: 0,
    ceoQueue: 0,
    contactMessages: 0,
    jobApplications: 0,
  });

  // Per-card inline inputs
  const [drafts, setDrafts] = useState<Record<number, {
    assignedTeam: string;
    assessmentDate: string;
    receptionistNotes: string;
    assessmentFindings: string;
    ceoPrice: string;
    ceoCurrency: "USD" | "LRD";
    ceoNotes: string;
  }>>({});
  const [busyId, setBusyId] = useState<number | null>(null);

  const loadWorkflow = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/workflow");
      if (res.ok) {
        const data = await res.json();
        setRequests(data.requests || []);
        setHistory(data.history || []);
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

  const getDraft = (r: WorkflowRequest) =>
    drafts[r.id] || {
      assignedTeam: r.assigned_team || technicians[0]?.full_name || "Field Assessment Team",
      assessmentDate: r.assessment_date || r.preferred_date || "",
      receptionistNotes: r.receptionist_notes || "",
      assessmentFindings: r.assessment_findings || "",
      ceoPrice: r.ceo_price ? String(r.ceo_price) : "",
      ceoCurrency: (r.ceo_currency === "LRD" ? "LRD" : "USD") as "USD" | "LRD",
      ceoNotes: r.ceo_notes || "Net 15 days upon approval. Includes supervised crew & PPE.",
    };

  const setDraftField = (r: WorkflowRequest, field: string, value: string) => {
    const cur = getDraft(r);
    setDrafts((prev) => ({
      ...prev,
      [r.id]: { ...cur, [field]: value },
    }));
  };

  async function runAction(payload: Record<string, unknown>, successMsg: string) {
    setBusyId(Number(payload.id));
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
        await loadWorkflow();
      }
    } finally {
      setBusyId(null);
    }
  }

  const stageBadge = (stage: string) => {
    if (stage === "Pending Receptionist Review") return "bg-amber-100 text-amber-900 border-amber-300";
    if (stage === "Assessment Assigned") return "bg-blue-100 text-blue-900 border-blue-300";
    if (stage === "Approved for Technicians & CEO Pricing" || stage === "Pending CEO Pricing") {
      return "bg-purple-100 text-purple-900 border-purple-300";
    }
    if (stage === "Priced & Quotation Sent" || stage === "In Field Execution") {
      return "bg-emerald-100 text-emerald-900 border-emerald-300";
    }
    if (stage === "Completed") return "bg-[#176B3A] text-white border-[#176B3A]";
    return "bg-gray-100 text-gray-800 border-gray-300";
  };

  const filteredRequests = requests.filter((r) => {
    if (queue === "receptionist") return true; // Receptionist sees all incoming & can track status
    if (queue === "technician") {
      return (
        r.tech_visible ||
        r.workflow_stage === "Assessment Assigned" ||
        r.workflow_stage === "Approved for Technicians & CEO Pricing" ||
        r.workflow_stage === "Priced & Quotation Sent" ||
        r.workflow_stage === "In Field Execution" ||
        r.workflow_stage === "Completed"
      );
    }
    if (queue === "ceo") {
      return (
        r.workflow_stage === "Pending CEO Pricing" ||
        r.workflow_stage === "Approved for Technicians & CEO Pricing" ||
        r.workflow_stage === "Priced & Quotation Sent" ||
        r.ceo_price !== null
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
            Office Intake, Routing &amp; Approval Desk
          </h2>
          <p className="text-xs text-[#68756D] mt-0.5">
            Every Quotation Form, Site Assessment, Contact Message &amp; Career Application submitted
            on the website arrives here live — routed from Receptionist &rarr; Technicians &rarr; CEO.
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

      {/* Role Queue Tabs (Horizontal Scrollable on Phones) */}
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
            <span>Receptionist Intake</span>
            <span className="rounded-full bg-[#65A844] text-white px-1.5 py-0.5 text-[10px]">
              {counts.receptionistQueue}
            </span>
          </button>
        )}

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
            <span>Technician &amp; Assessments</span>
            <span className="rounded-full bg-blue-600 text-white px-1.5 py-0.5 text-[10px]">
              {counts.technicianQueue}
            </span>
          </button>
        )}

        {canCeo && (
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
            <span>CEO Pricing &amp; Approvals</span>
            <span className="rounded-full bg-purple-700 text-white px-1.5 py-0.5 text-[10px]">
              {counts.ceoQueue}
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

      {/* SERVICE / QUOTATION / ASSESSMENT QUEUES */}
      {(queue === "receptionist" || queue === "technician" || queue === "ceo") && (
        <div className="space-y-4">
          {filteredRequests.length === 0 ? (
            <div className="bg-white border border-[#DDE5DF] p-8 text-center text-xs text-[#68756D]">
              No requests currently in this queue. When a visitor submits a Quotation, Site
              Assessment, or Corporate form on the website, it will appear here immediately.
            </div>
          ) : (
            filteredRequests.map((r) => {
              const d = getDraft(r);
              const reqHistory = history.filter((h) => h.request_id === r.id).slice(0, 4);

              return (
                <div key={r.id} className="bg-white border border-[#DDE5DF] p-4 sm:p-5 space-y-4">
                  {/* Top Row */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 border-b border-[#EEF3EF] pb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#176B3A]">
                          {r.reference_number}
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-[#F5F8F4] border border-[#DDE5DF] text-[#103D2B]">
                          {r.source_form}
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 border ${stageBadge(r.workflow_stage)}`}>
                          {r.workflow_stage}
                        </span>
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
                        <p className="text-[10px] uppercase text-[#68756D]">Email &amp; Type</p>
                        <p className="font-semibold text-[#141D18] truncate">{r.email || "No email provided"}</p>
                        <p className="text-[11px] text-[#68756D]">{r.customer_type} • {r.service_frequency}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#176B3A] mt-0.5 shrink-0" />
                      <div>
                        <p className="text-[10px] uppercase text-[#68756D]">Property &amp; Location</p>
                        <p className="font-semibold text-[#141D18]">{r.property_location}</p>
                        <p className="text-[11px] text-[#68756D]">{r.property_type}{r.estimated_size ? ` (${r.estimated_size})` : ""}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-[#176B3A] mt-0.5 shrink-0" />
                      <div>
                        <p className="text-[10px] uppercase text-[#68756D]">Preferred Date / Team</p>
                        <p className="font-semibold text-[#141D18]">{r.assessment_date || r.preferred_date || "Flexible"}</p>
                        {r.assigned_team && <p className="text-[11px] text-[#176B3A] font-semibold">Team: {r.assigned_team}</p>}
                      </div>
                    </div>
                  </div>

                  {r.additional_requirements && (
                    <p className="text-xs text-[#202B25] bg-white border-l-2 border-[#176B3A] pl-3 py-1">
                      <span className="font-bold">Client Notes:</span> {r.additional_requirements}
                    </p>
                  )}

                  {/* Existing Notes & Pricing Summary */}
                  {(r.receptionist_notes || r.assessment_findings || r.ceo_price !== null) && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                      {r.receptionist_notes && (
                        <div className="p-2.5 bg-amber-50/70 border border-amber-200">
                          <p className="font-bold text-amber-900 text-[10px] uppercase">Receptionist Notes</p>
                          <p className="mt-0.5 text-amber-950">{r.receptionist_notes}</p>
                        </div>
                      )}
                      {r.assessment_findings && (
                        <div className="p-2.5 bg-blue-50/70 border border-blue-200">
                          <p className="font-bold text-blue-900 text-[10px] uppercase">Technician Assessment Findings</p>
                          <p className="mt-0.5 text-blue-950">{r.assessment_findings}</p>
                        </div>
                      )}
                      {r.ceo_price !== null && (
                        <div className="p-2.5 bg-emerald-50 border border-emerald-300">
                          <p className="font-bold text-emerald-900 text-[10px] uppercase">
                            CEO Approved Price {r.quotation_number ? `(${r.quotation_number})` : ""}
                          </p>
                          <p className="mt-0.5 text-base font-extrabold text-[#176B3A]">
                            {r.ceo_currency} {Number(r.ceo_price).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                          </p>
                          {r.ceo_notes && <p className="text-[11px] text-emerald-900 mt-0.5">{r.ceo_notes}</p>}
                        </div>
                      )}
                    </div>
                  )}

                  {/* RECEPTIONIST CONTROLS */}
                  {queue === "receptionist" && canReceptionist && (
                    <div className="border-t border-[#EEF3EF] pt-3 space-y-3">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#103D2B]">
                        Receptionist Routing Actions
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                        <div>
                          <label className="block text-[10px] font-semibold text-[#68756D] mb-1">
                            Assign Technician / Field Team
                          </label>
                          <input
                            type="text"
                            value={d.assignedTeam}
                            onChange={(e) => setDraftField(r, "assignedTeam", e.target.value)}
                            placeholder="e.g., Field Assessment Team A"
                            className="w-full border border-[#CBD6CE] px-2.5 py-2 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-[#68756D] mb-1">
                            Assessment Date (if needed)
                          </label>
                          <input
                            type="date"
                            value={d.assessmentDate}
                            onChange={(e) => setDraftField(r, "assessmentDate", e.target.value)}
                            className="w-full border border-[#CBD6CE] px-2.5 py-2 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-[#68756D] mb-1">
                            Receptionist Notes for Tech / CEO
                          </label>
                          <input
                            type="text"
                            value={d.receptionistNotes}
                            onChange={(e) => setDraftField(r, "receptionistNotes", e.target.value)}
                            placeholder="Instructions or urgency..."
                            className="w-full border border-[#CBD6CE] px-2.5 py-2 text-xs"
                          />
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() =>
                            runAction(
                              {
                                action: "receptionist_approve_tech_and_ceo",
                                id: r.id,
                                assignedTeam: d.assignedTeam,
                                receptionistNotes: d.receptionistNotes,
                              },
                              "Approved for Technicians & sent to CEO for pricing!"
                            )
                          }
                          className="inline-flex items-center gap-1.5 bg-[#176B3A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#103D2B] disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approve for Technicians &amp; CEO Pricing
                        </button>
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
                          Needs Assessment &rarr; Assign Team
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
                              "Forwarded directly to CEO for pricing!"
                            )
                          }
                          className="inline-flex items-center gap-1.5 border border-[#103D2B] bg-white px-3.5 py-2 text-xs font-semibold text-[#103D2B] hover:bg-[#F5F8F4] disabled:opacity-50"
                        >
                          <Send className="h-3.5 w-3.5" />
                          Send Directly to CEO
                        </button>
                      </div>
                    </div>
                  )}

                  {/* TECHNICIAN CONTROLS */}
                  {queue === "technician" && canTechnician && (
                    <div className="border-t border-[#EEF3EF] pt-3 space-y-3">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-blue-900">
                        Technician Field Assessment &amp; Execution
                      </p>
                      <textarea
                        rows={2}
                        value={d.assessmentFindings}
                        onChange={(e) => setDraftField(r, "assessmentFindings", e.target.value)}
                        placeholder="Enter site assessment findings, bin/truck requirements, labor hours, or execution notes..."
                        className="w-full border border-[#CBD6CE] px-3 py-2 text-xs"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() =>
                            runAction(
                              {
                                action: "technician_complete_assessment",
                                id: r.id,
                                assessmentFindings: d.assessmentFindings,
                              },
                              "Assessment completed and forwarded to CEO for pricing!"
                            )
                          }
                          className="inline-flex items-center gap-1.5 bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                        >
                          <Send className="h-3.5 w-3.5" />
                          Complete Assessment &rarr; Send to CEO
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
                              "Field execution started!"
                            )
                          }
                          className="inline-flex items-center gap-1.5 border border-[#176B3A] bg-white px-3.5 py-2 text-xs font-semibold text-[#176B3A] hover:bg-[#F5F8F4]"
                        >
                          Start Field Execution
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
                              "Job marked completed!"
                            )
                          }
                          className="inline-flex items-center gap-1.5 bg-[#176B3A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#103D2B]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Mark Work Completed
                        </button>
                      </div>
                    </div>
                  )}

                  {/* CEO PRICING & APPROVAL CONTROLS */}
                  {queue === "ceo" && canCeo && (
                    <div className="border-t border-[#EEF3EF] pt-3 space-y-3">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-purple-900">
                        CEO Official Pricing &amp; Quotation Approval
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
                            Approved Price *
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
                            CEO Approval Notes / Payment Terms
                          </label>
                          <input
                            type="text"
                            value={d.ceoNotes}
                            onChange={(e) => setDraftField(r, "ceoNotes", e.target.value)}
                            className="w-full border border-[#CBD6CE] px-2.5 py-2 text-xs"
                          />
                        </div>
                      </div>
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
                            "Official price approved and quotation issued!"
                          )
                        }
                        className="inline-flex items-center gap-1.5 bg-[#103D2B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#176B3A] disabled:opacity-50"
                      >
                        <DollarSign className="h-3.5 w-3.5" />
                        Approve Price &amp; Issue Official Quotation
                      </button>
                    </div>
                  )}

                  {/* Handoff Audit Trail */}
                  {reqHistory.length > 0 && (
                    <div className="border-t border-[#EEF3EF] pt-2.5 text-[11px] text-[#68756D] space-y-1">
                      <p className="font-bold uppercase tracking-wider text-[10px] text-[#4C5C53]">
                        Recent Approval Trail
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
                      {a.full_name} — {a.job_title}
                    </p>
                    <p className="text-[#68756D]">
                      {a.phone} • {a.email} {a.location ? `• ${a.location}` : ""}
                    </p>
                  </div>
                  <span className="px-2.5 py-0.5 text-[10px] font-bold bg-[#F5F8F4] border border-[#DDE5DF] text-[#176B3A]">
                    {a.status}
                  </span>
                </div>
                {a.cover_note && <p className="text-[#202B25] whitespace-pre-line">{a.cover_note}</p>}
                <div className="flex flex-wrap gap-2 pt-1">
                  {["Shortlisted", "Interview", "Hired", "Rejected"].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() =>
                        runAction(
                          { action: "update_career_status", id: a.id, status: st },
                          `Application marked as ${st}.`
                        )
                      }
                      className="border border-[#DDE5DF] bg-[#F5F8F4] px-3 py-1 text-[11px] font-semibold text-[#103D2B] hover:border-[#176B3A]"
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
