"use client";

import React from "react";
import { Check } from "lucide-react";

export const WORKFLOW_STAGES = [
  { key: "requested", label: "Quote Requested" },
  { key: "assessment", label: "Assessment" },
  { key: "approved", label: "Quote Approved" },
  { key: "accepted", label: "Client Accepted" },
  { key: "paid", label: "Payment Confirmed" },
  { key: "scheduled", label: "Work Scheduled" },
  { key: "in_progress", label: "In Progress" },
  { key: "completed", label: "Completed" },
] as const;

export function getStageIndex(params: {
  workflowStage?: string | null;
  clientDecision?: string | null;
  paymentStatus?: string | null;
  workProgress?: number | null;
}): number {
  const stage = (params.workflowStage || "").toLowerCase();
  const paid = params.paymentStatus === "Paid" || params.paymentStatus === "Partial";
  const progress = Number(params.workProgress || 0);

  if (stage.includes("completed") || progress >= 100) return 7;
  if (stage.includes("field execution") || stage.includes("in progress") || progress >= 40) return 6;
  if (stage.includes("work scheduled") || stage.includes("service scheduled")) return 5;
  if (stage.includes("payment confirmed") || paid) return 4;
  if (stage.includes("quote accepted") || params.clientDecision === "Accepted") return 3;
  if (stage.includes("priced") || stage.includes("quotation sent")) return 2;
  if (
    stage.includes("assessment") ||
    stage.includes("approved for technicians") ||
    stage.includes("pending ceo")
  ) {
    return 1;
  }
  return 0;
}

export function StageProgressBar({
  workflowStage,
  clientDecision,
  paymentStatus,
  workProgress = 0,
}: {
  workflowStage?: string | null;
  clientDecision?: string | null;
  paymentStatus?: string | null;
  workProgress?: number | null;
}) {
  const activeIdx = getStageIndex({ workflowStage, clientDecision, paymentStatus, workProgress });
  const pct = Math.max(0, Math.min(100, Number(workProgress || 0)));

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
        {WORKFLOW_STAGES.map((st, idx) => {
          const isDone = idx < activeIdx || (activeIdx === 7 && idx === 7);
          const isCurrent = idx === activeIdx && activeIdx < 7;
          return (
            <div key={st.key} className="flex flex-col items-start gap-1">
              <div className="flex items-center gap-1 w-full">
                <span
                  className={`h-4 w-4 rounded-full flex items-center justify-center text-[9px] font-bold shrink-0 ${
                    isDone
                      ? "bg-[#176B3A] text-white"
                      : isCurrent
                        ? "bg-[#103D2B] text-[#8FD16A] ring-2 ring-[#65A844]/40"
                        : "bg-[#E6ECE8] text-[#68756D]"
                  }`}
                >
                  {isDone ? <Check className="h-2.5 w-2.5" /> : idx + 1}
                </span>
                <div
                  className={`h-1 flex-1 ${
                    isDone ? "bg-[#176B3A]" : isCurrent ? "bg-[#65A844]" : "bg-[#E6ECE8]"
                  }`}
                />
              </div>
              <span
                className={`text-[10px] leading-tight ${
                  isDone || isCurrent ? "font-bold text-[#103D2B]" : "text-[#68756D]"
                }`}
              >
                {st.label}
              </span>
            </div>
          );
        })}
      </div>

      {(activeIdx >= 5 || pct > 0) && (
        <div className="bg-[#F5F8F4] border border-[#DDE5DF] px-3 py-2 flex items-center gap-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#103D2B] shrink-0">
            Work Progress: {pct}%
          </span>
          <div className="h-2 flex-1 bg-[#DCE3DE] overflow-hidden">
            <div
              className="h-full bg-[#176B3A] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
