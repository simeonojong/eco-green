import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser, logAudit } from "@/lib/auth";
import { recordLifecycleEvent } from "@/lib/lifecycle";
import { dispatchNotification } from "@/lib/notifications";
import {
  hasCloudDb,
  listCloudServiceRequests,
  listCloudPayments,
  listCloudQuotations,
  listCloudWorkflowHistoryForRequests,
  updateCloudWorkflowRequest,
  getCloudServiceRequestById,
} from "@/lib/neon-workflow";

export async function GET() {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getDb();
  let customer = db.prepare("SELECT * FROM customers WHERE user_id = ?").get(user.id) as
    | Record<string, unknown>
    | undefined;

  if (!customer) {
    const res = db
      .prepare("INSERT INTO customers (user_id, full_name, customer_type, email, phone) VALUES (?, ?, 'Corporate', ?, '')")
      .run(user.id, user.fullName, user.email);
    customer = db.prepare("SELECT * FROM customers WHERE id = ?").get(Number(res.lastInsertRowid)) as Record<string, unknown>;
  }

  const custId = Number(customer.id);
  const properties = db.prepare("SELECT * FROM customer_properties WHERE customer_id = ? ORDER BY created_at DESC").all(custId);
  const localRequests = db
    .prepare("SELECT * FROM service_requests WHERE customer_id = ? OR LOWER(email) = LOWER(?) ORDER BY created_at DESC")
    .all(custId, user.email);
  const rawQuotations = db
    .prepare(
      "SELECT * FROM quotations WHERE (customer_id = ? OR LOWER(customer_email) = LOWER(?)) AND status != 'Draft' ORDER BY created_at DESC"
    )
    .all(custId, user.email) as Record<string, unknown>[];
  const itemsStmt = db.prepare("SELECT * FROM quotation_items WHERE quotation_id = ? ORDER BY sort_order ASC");
  const quotations = rawQuotations.map((q) => ({
    ...q,
    items: itemsStmt.all(Number(q.id)),
  }));
  const appointments = db
    .prepare("SELECT * FROM appointments WHERE customer_id = ? ORDER BY scheduled_date ASC")
    .all(custId);
  const feedback = db
    .prepare("SELECT * FROM customer_feedback WHERE customer_id = ? ORDER BY created_at DESC")
    .all(custId);

  const today = new Date().toISOString().slice(0, 10);
  const rawJobs = db
    .prepare("SELECT * FROM client_jobs WHERE customer_id = ? ORDER BY created_at DESC")
    .all(custId) as Record<string, unknown>[];
  const localPayments = db
    .prepare(
      `SELECT p.*, j.job_number, j.title as job_title
       FROM financial_payments p
       LEFT JOIN client_jobs j ON p.job_id = j.id
       WHERE p.customer_id = ?
       ORDER BY p.payment_date DESC, p.id DESC`
    )
    .all(custId) as Record<string, unknown>[];

  const paidByJob = new Map<number, number>();
  for (const p of localPayments) {
    if (p.job_id) {
      const jid = Number(p.job_id);
      paidByJob.set(jid, (paidByJob.get(jid) || 0) + Number(p.amount || 0));
    }
  }

  const jobs: Record<string, unknown>[] = rawJobs.map((j) => {
    const contract = Number(j.contract_amount || 0);
    const paid = paidByJob.get(Number(j.id)) || 0;
    const balance = Math.max(0, Number((contract - paid).toFixed(2)));
    const dueDate = j.due_date ? String(j.due_date) : null;
    const isOverdue = Boolean(dueDate && balance > 0 && dueDate < today && j.status !== "Cancelled");
    return { ...j, amount_paid: paid, balance_due: balance, is_overdue: isOverdue };
  });

  // Load persistent Neon Postgres requests, payments, and stage-by-stage history
  const cloudRequests = hasCloudDb()
    ? await listCloudServiceRequests({ roleSlug: "customer", email: user.email })
    : [];
  const cloudPayments = hasCloudDb()
    ? await listCloudPayments({ email: user.email })
    : [];
  const cloudQuotations = hasCloudDb()
    ? await listCloudQuotations({ roleSlug: "customer", email: user.email })
    : [];
  const cloudHistory = hasCloudDb()
    ? await listCloudWorkflowHistoryForRequests(cloudRequests.map((r) => r.id))
    : [];

  // Combine financial totals across SQLite jobs + Neon Postgres approved quotes & payments
  const localBilled = jobs
    .filter((j) => j.status !== "Cancelled")
    .reduce((s, j) => s + Number(j.contract_amount || 0), 0);
  const cloudBilled = cloudRequests
    .filter((r) => r.ceo_price !== null && r.client_decision !== "Declined")
    .reduce((s, r) => s + Number(r.ceo_price || 0), 0);

  const localPaid = localPayments.reduce((s, p) => s + Number(p.amount || 0), 0);
  const cloudPaid = cloudPayments.reduce((s, p) => s + Number(p.amount || 0), 0);

  const totalBilled = Number((localBilled + cloudBilled).toFixed(2));
  const totalPaid = Number((localPaid + cloudPaid).toFixed(2));
  const totalBalance = Math.max(0, Number((totalBilled - totalPaid).toFixed(2)));
  const overdueAmount = Number(
    jobs.filter((j) => j.is_overdue).reduce((s, j) => s + Number(j.balance_due || 0), 0).toFixed(2)
  );

  const lifecycleEvents = db
    .prepare("SELECT * FROM lifecycle_events WHERE customer_id = ? ORDER BY created_at DESC LIMIT 80")
    .all(custId);

  return NextResponse.json({
    user: {
      email: user.email,
      fullName: user.fullName,
      phone: user.phone || "",
      avatarUrl: user.avatarUrl || "",
      roleName: user.roleName,
    },
    customer,
    properties,
    requests: cloudRequests.length > 0 ? cloudRequests : localRequests,
    cloudRequests,
    cloudPayments,
    cloudHistory,
    quotations: cloudQuotations.length > 0 ? cloudQuotations : quotations,
    appointments,
    feedback,
    jobs,
    payments: localPayments,
    lifecycleEvents,
    financialSummary: { totalBilled, totalPaid, totalBalance, overdueAmount },
  });
}

export async function POST(req: NextRequest) {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const db = getDb();
  const customer = db.prepare("SELECT id FROM customers WHERE user_id = ?").get(user.id) as { id: number } | undefined;
  if (!customer) return NextResponse.json({ error: "Customer profile not found" }, { status: 404 });

  if (body.action === "accept_cloud_quote" || body.action === "decline_cloud_quote") {
    const reqId = Number(body.requestId);
    if (!reqId || !hasCloudDb()) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }
    const existing = await getCloudServiceRequestById(reqId);
    if (!existing) {
      return NextResponse.json({ error: "Quotation request not found." }, { status: 404 });
    }
    const userEmail = user.email.trim().toLowerCase();
    const owns =
      (existing.email || "").trim().toLowerCase() === userEmail ||
      (existing.portal_email || "").trim().toLowerCase() === userEmail;
    if (!owns) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const updated = await updateCloudWorkflowRequest({
      id: reqId,
      actorName: user.fullName,
      actorRole: "Customer",
      action: body.action === "accept_cloud_quote" ? "client_accept_quote" : "client_decline_quote",
      receptionistNotes: body.note || undefined,
    });

    dispatchNotification({
      title: `Quotation ${existing.quotation_number || existing.reference_number} ${body.action === "accept_cloud_quote" ? "Accepted" : "Declined"}`,
      message: `${user.fullName} ${body.action === "accept_cloud_quote" ? "accepted" : "declined"} the quotation for ${existing.service_name}.`,
      link: "/admin",
      dedupKey: `client-decision-${reqId}-${Date.now()}`,
    });

    logAudit({
      user,
      action: body.action === "accept_cloud_quote" ? "PORTAL_ACCEPT_QUOTE" : "PORTAL_DECLINE_QUOTE",
      entityType: "service_request",
      entityId: reqId,
    });

    return NextResponse.json({ ok: true, request: updated });
  }

  if (body.action === "add_property") {
    db.prepare(
      "INSERT INTO customer_properties (customer_id, property_name, property_type, location, estimated_size, notes) VALUES (?, ?, ?, ?, ?, ?)"
    ).run(customer.id, body.propertyName, body.propertyType, body.location, body.estimatedSize || null, body.notes || null);
    logAudit({ user, action: "PORTAL_ADD_PROPERTY", entityType: "customer_property", entityId: customer.id });
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  if (body.action === "submit_feedback") {
    db.prepare(
      "INSERT INTO customer_feedback (customer_id, feedback_type, rating, subject, message) VALUES (?, ?, ?, ?, ?)"
    ).run(customer.id, body.feedbackType || "Feedback", body.rating || null, body.subject, body.message);
    logAudit({ user, action: "PORTAL_SUBMIT_FEEDBACK", entityType: "customer_feedback", entityId: customer.id });
    recordLifecycleEvent({
      customerId: customer.id,
      stage: body.feedbackType === "Complaint" ? "Complaint" : "Feedback",
      title: `${body.feedbackType || "Feedback"}: ${body.subject}`,
      details: body.message,
      actorName: user.fullName,
    });
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  if (body.action === "update_profile") {
    db.prepare("UPDATE customers SET phone = ?, whatsapp = ?, address = ?, company_name = ?, updated_at = datetime('now') WHERE id = ?").run(
      body.phone || "",
      body.whatsapp || "",
      body.address || "",
      body.companyName || null,
      customer.id
    );
    logAudit({ user, action: "PORTAL_UPDATE_PROFILE", entityType: "customer", entityId: customer.id });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
