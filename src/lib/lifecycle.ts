import { getDb } from "./db";

export function recordLifecycleEvent(params: {
  customerId?: number | null;
  serviceRequestId?: number | null;
  jobId?: number | null;
  stage:
    | "Created"
    | "Assigned"
    | "Quoted"
    | "Approved"
    | "Scheduled"
    | "In Progress"
    | "Executed"
    | "Payment"
    | "Complaint"
    | "Feedback";
  title: string;
  details?: string;
  actorName?: string;
}) {
  try {
    const db = getDb();
    db.prepare(
      `INSERT INTO lifecycle_events (customer_id, service_request_id, job_id, stage, title, details, actor_name)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      params.customerId ?? null,
      params.serviceRequestId ?? null,
      params.jobId ?? null,
      params.stage,
      params.title,
      params.details ?? "",
      params.actorName ?? "Ecogreen System"
    );
  } catch (err) {
    console.error("Lifecycle log error:", err);
  }
}
