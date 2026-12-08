import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser, hasPermission, logAudit } from "@/lib/auth";
import { recordLifecycleEvent } from "@/lib/lifecycle";
import {
  hasCloudDb,
  listCloudServiceRequests,
  listCloudPayments,
  upsertCloudPortalUser,
} from "@/lib/neon-workflow";

export async function GET() {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user || (!hasPermission(user, "dashboard.view") && !hasPermission(user, "finance.manage"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const db = getDb();
  const today = new Date().toISOString().slice(0, 10);

  // Unified live data from Neon Postgres so Finance & Client Accounts is 100% synced with Operations Pipeline
  if (hasCloudDb()) {
    const [cloudRequests, cloudPayments] = await Promise.all([
      listCloudServiceRequests(),
      listCloudPayments(),
    ]);

    const reqById = new Map(cloudRequests.map((r) => [r.id, r]));

    // Build unified Jobs list from all quoted/active cloud requests
    const jobs = cloudRequests
      .filter((r) => r.ceo_price !== null || Number(r.amount_paid || 0) > 0)
      .map((r) => {
        const contract = Number(r.ceo_price || 0);
        const paid = Number(r.amount_paid || 0);
        const balance = Math.max(0, Number((contract - paid).toFixed(2)));
        const status =
          r.workflow_stage === "Completed" || r.status === "Completed"
            ? "Work Done"
            : r.workflow_stage === "In Field Execution"
              ? "In Progress"
              : r.service_frequency?.toLowerCase().includes("monthly") ||
                  r.service_frequency?.toLowerCase().includes("contract")
                ? "Retainer Active"
                : "Work To Be Done";

        return {
          id: r.id,
          job_number: r.quotation_number || r.reference_number,
          customer_id: r.id,
          customer_name: r.full_name,
          customer_company: r.company_name,
          customer_phone: r.phone,
          title: r.service_name,
          service_type: r.service_name,
          job_category:
            r.service_frequency?.toLowerCase().includes("monthly") ||
            r.service_frequency?.toLowerCase().includes("contract")
              ? "Retainer"
              : "One-Time",
          status,
          location: r.property_location,
          scheduled_date: r.scheduled_work_date || r.assessment_date || r.preferred_date,
          due_date: null,
          contract_amount: contract,
          currency: r.ceo_currency || "USD",
          amount_paid: paid,
          balance_due: balance,
          is_overdue: false,
          supervisor_notes: r.assessment_findings || r.ceo_notes || "",
        };
      });

    // Build unified Payments list
    const payments = cloudPayments.map((p) => {
      const req = reqById.get(p.request_id);
      return {
        id: p.id,
        receipt_number: p.receipt_number,
        customer_id: p.request_id,
        customer_name: req?.full_name || p.customer_email || "Client",
        customer_company: req?.company_name || null,
        job_id: p.request_id,
        job_number: req?.quotation_number || req?.reference_number || `REQ-${p.request_id}`,
        job_title: req?.service_name || "EcoGreen Service",
        amount: Number(p.amount || 0),
        currency: p.currency || "USD",
        payment_method: p.payment_method,
        payment_date: p.payment_date,
        reference_code: p.reference_code,
        notes: p.notes,
      };
    });

    // Group unified Client Accounts by email/phone
    const clientMap = new Map<
      string,
      {
        id: number;
        full_name: string;
        company_name: string | null;
        customer_type: string;
        email: string | null;
        phone: string;
        address: string;
        total_billed: number;
        total_paid: number;
        balance_due: number;
        overdue_amount: number;
        jobs_todo: number;
        jobs_done: number;
        jobs_retainer: number;
      }
    >();

    for (const r of cloudRequests) {
      const key = (r.portal_email || r.email || r.phone || r.full_name).trim().toLowerCase();
      const existing = clientMap.get(key) || {
        id: r.id,
        full_name: r.full_name,
        company_name: r.company_name,
        customer_type: r.customer_type,
        email: r.email || r.portal_email,
        phone: r.phone,
        address: r.property_location,
        total_billed: 0,
        total_paid: 0,
        balance_due: 0,
        overdue_amount: 0,
        jobs_todo: 0,
        jobs_done: 0,
        jobs_retainer: 0,
      };

      const billed = Number(r.ceo_price || 0);
      const paid = Number(r.amount_paid || 0);
      existing.total_billed = Number((existing.total_billed + billed).toFixed(2));
      existing.total_paid = Number((existing.total_paid + paid).toFixed(2));
      existing.balance_due = Math.max(0, Number((existing.total_billed - existing.total_paid).toFixed(2)));

      if (r.workflow_stage === "Completed" || r.status === "Completed") {
        existing.jobs_done += 1;
      } else if (
        r.service_frequency?.toLowerCase().includes("monthly") ||
        r.service_frequency?.toLowerCase().includes("contract")
      ) {
        existing.jobs_retainer += 1;
      } else {
        existing.jobs_todo += 1;
      }

      clientMap.set(key, existing);
    }

    const customers = Array.from(clientMap.values());

    const summary = {
      totalBilledUsd: Number(
        jobs
          .filter((j) => j.currency === "USD")
          .reduce((s, j) => s + Number(j.contract_amount || 0), 0)
          .toFixed(2)
      ),
      totalCollectedUsd: Number(
        payments
          .filter((p) => p.currency === "USD")
          .reduce((s, p) => s + Number(p.amount || 0), 0)
          .toFixed(2)
      ),
      totalBalanceUsd: Number(
        jobs
          .filter((j) => j.currency === "USD")
          .reduce((s, j) => s + Number(j.balance_due || 0), 0)
          .toFixed(2)
      ),
      totalOverdueUsd: 0,
      activeRetainers: jobs.filter((j) => j.status === "Retainer Active" || j.job_category === "Retainer").length,
      workToBeDone: jobs.filter((j) => j.status === "Work To Be Done" || j.status === "In Progress").length,
      workDone: jobs.filter((j) => j.status === "Work Done").length,
    };

    return NextResponse.json({ summary, customers, jobs, payments, cloudConnected: true });
  }

  // Local SQLite fallback when DATABASE_URL is absent
  const rawCustomers = db.prepare("SELECT * FROM customers ORDER BY created_at DESC").all() as Record<string, unknown>[];
  const rawJobs = db
    .prepare(
      `SELECT j.*, c.full_name as customer_name, c.company_name as customer_company, c.phone as customer_phone
       FROM client_jobs j
       JOIN customers c ON j.customer_id = c.id
       ORDER BY j.created_at DESC`
    )
    .all() as Record<string, unknown>[];
  const payments = db
    .prepare(
      `SELECT p.*, c.full_name as customer_name, c.company_name as customer_company, j.job_number, j.title as job_title
       FROM financial_payments p
       JOIN customers c ON p.customer_id = c.id
       LEFT JOIN client_jobs j ON p.job_id = j.id
       ORDER BY p.payment_date DESC, p.id DESC`
    )
    .all() as Record<string, unknown>[];

  const paidByJob = new Map<number, number>();
  const paidByCustomer = new Map<number, number>();
  for (const p of payments) {
    const amt = Number(p.amount || 0);
    const cid = Number(p.customer_id);
    paidByCustomer.set(cid, (paidByCustomer.get(cid) || 0) + amt);
    if (p.job_id) {
      const jid = Number(p.job_id);
      paidByJob.set(jid, (paidByJob.get(jid) || 0) + amt);
    }
  }

  const jobs: Record<string, unknown>[] = rawJobs.map((j) => {
    const jid = Number(j.id);
    const contract = Number(j.contract_amount || 0);
    const paid = paidByJob.get(jid) || 0;
    const balance = Math.max(0, Number((contract - paid).toFixed(2)));
    const dueDate = j.due_date ? String(j.due_date) : null;
    const isOverdue = Boolean(dueDate && balance > 0 && dueDate < today && j.status !== "Cancelled");
    return {
      ...j,
      amount_paid: paid,
      balance_due: balance,
      is_overdue: isOverdue,
    };
  });

  const billedByCustomer = new Map<number, number>();
  const overdueByCustomer = new Map<number, number>();
  const jobsCountByCustomer = new Map<number, { todo: number; done: number; retainer: number }>();

  for (const j of jobs) {
    const cid = Number(j.customer_id);
    if (j.status !== "Cancelled") {
      billedByCustomer.set(cid, (billedByCustomer.get(cid) || 0) + Number(j.contract_amount || 0));
    }
    if (j.is_overdue) {
      overdueByCustomer.set(cid, (overdueByCustomer.get(cid) || 0) + Number(j.balance_due || 0));
    }
    const counts = jobsCountByCustomer.get(cid) || { todo: 0, done: 0, retainer: 0 };
    if (j.status === "Work Done") counts.done += 1;
    else if (j.status === "Retainer Active" || j.job_category === "Retainer") counts.retainer += 1;
    else if (j.status !== "Cancelled") counts.todo += 1;
    jobsCountByCustomer.set(cid, counts);
  }

  const customers = rawCustomers.map((c) => {
    const cid = Number(c.id);
    const billed = Number((billedByCustomer.get(cid) || 0).toFixed(2));
    const paid = Number((paidByCustomer.get(cid) || 0).toFixed(2));
    const balance = Math.max(0, Number((billed - paid).toFixed(2)));
    const overdue = Number((overdueByCustomer.get(cid) || 0).toFixed(2));
    const counts = jobsCountByCustomer.get(cid) || { todo: 0, done: 0, retainer: 0 };
    return {
      ...c,
      total_billed: billed,
      total_paid: paid,
      balance_due: balance,
      overdue_amount: overdue,
      jobs_todo: counts.todo,
      jobs_done: counts.done,
      jobs_retainer: counts.retainer,
    };
  });

  const summary = {
    totalBilledUsd: Number(
      jobs
        .filter((j) => j.currency === "USD" && j.status !== "Cancelled")
        .reduce((s, j) => s + Number(j.contract_amount || 0), 0)
        .toFixed(2)
    ),
    totalCollectedUsd: Number(
      payments
        .filter((p) => p.currency === "USD")
        .reduce((s, p) => s + Number(p.amount || 0), 0)
        .toFixed(2)
    ),
    totalBalanceUsd: Number(
      jobs
        .filter((j) => j.currency === "USD" && j.status !== "Cancelled")
        .reduce((s, j) => s + Number(j.balance_due || 0), 0)
        .toFixed(2)
    ),
    totalOverdueUsd: Number(
      jobs
        .filter((j) => j.currency === "USD" && j.is_overdue)
        .reduce((s, j) => s + Number(j.balance_due || 0), 0)
        .toFixed(2)
    ),
    activeRetainers: jobs.filter((j) => j.status === "Retainer Active" || j.job_category === "Retainer").length,
    workToBeDone: jobs.filter((j) => j.status === "Work To Be Done" || j.status === "In Progress").length,
    workDone: jobs.filter((j) => j.status === "Work Done").length,
  };

  return NextResponse.json({ summary, customers, jobs, payments, cloudConnected: false });
}

export async function POST(req: NextRequest) {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user || (!hasPermission(user, "customers.manage") && !hasPermission(user, "finance.manage"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const db = getDb();
  const year = new Date().getFullYear();

  if (body.action === "create_customer") {
    let userId: number | null = null;
    if (body.createPortalAccount && body.email && body.portalPassword) {
      const hash = bcrypt.hashSync(body.portalPassword, 10);
      if (hasCloudDb()) {
        await upsertCloudPortalUser({
          email: body.email,
          passwordHash: hash,
          fullName: body.fullName,
          companyName: body.companyName || null,
          phone: body.phone || null,
          whatsapp: body.whatsapp || null,
          address: body.address || null,
          resetPassword: true,
        });
      }
      const existing = db.prepare("SELECT id FROM users WHERE LOWER(email) = LOWER(?)").get(body.email) as { id: number } | undefined;
      if (!existing) {
        const customerRole = db.prepare("SELECT id FROM roles WHERE slug = 'customer'").get() as { id: number };
        const uRes = db
          .prepare("INSERT INTO users (email, password_hash, full_name, phone, role_id) VALUES (?, ?, ?, ?, ?)")
          .run(body.email, hash, body.fullName, body.phone || null, customerRole.id);
        userId = Number(uRes.lastInsertRowid);
      } else {
        userId = existing.id;
      }
    }

    const res = db
      .prepare(
        `INSERT INTO customers (user_id, full_name, company_name, customer_type, email, phone, whatsapp, address, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        userId,
        body.fullName,
        body.companyName || null,
        body.customerType || "Corporate",
        body.email || null,
        body.phone,
        body.whatsapp || null,
        body.address || null,
        body.notes || null
      );

    logAudit({ user, action: "CREATE_CUSTOMER_ACCOUNT", entityType: "customer", entityId: Number(res.lastInsertRowid) });
    return NextResponse.json({ id: Number(res.lastInsertRowid) }, { status: 201 });
  }

  if (body.action === "create_job") {
    const countRow = db.prepare("SELECT COUNT(*) as c FROM client_jobs").get() as { c: number };
    const jobNumber = `JOB-${year}-${String(countRow.c + 1).padStart(4, "0")}`;
    const res = db
      .prepare(
        `INSERT INTO client_jobs (
          job_number, customer_id, title, service_type, job_category, status,
          location, scheduled_date, retainer_cycle, contract_amount, currency, due_date, supervisor_notes, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        jobNumber,
        Number(body.customerId),
        body.title,
        body.serviceType || "Integrated Waste Management & Disposal",
        body.jobCategory || "One-Time",
        body.status || "Work To Be Done",
        body.location || "Monrovia, Liberia",
        body.scheduledDate || null,
        body.retainerCycle || null,
        Number(body.contractAmount || 0),
        body.currency || "USD",
        body.dueDate || null,
        body.supervisorNotes || "",
        user.id
      );

    logAudit({ user, action: "CREATE_CLIENT_JOB", entityType: "client_job", entityId: Number(res.lastInsertRowid), details: { jobNumber } });
    recordLifecycleEvent({
      customerId: Number(body.customerId),
      jobId: Number(res.lastInsertRowid),
      stage: "Assigned",
      title: `Job ${jobNumber} Created: ${body.title}`,
      details: `${body.jobCategory || "One-Time"} • ${body.currency || "USD"} ${Number(body.contractAmount || 0).toFixed(2)}`,
      actorName: user.fullName,
    });
    return NextResponse.json({ id: Number(res.lastInsertRowid), jobNumber }, { status: 201 });
  }

  if (body.action === "record_payment") {
    const countRow = db.prepare("SELECT COUNT(*) as c FROM financial_payments").get() as { c: number };
    const receiptNumber = `PAY-${year}-${String(countRow.c + 1).padStart(4, "0")}`;
    const res = db
      .prepare(
        `INSERT INTO financial_payments (
          receipt_number, customer_id, job_id, amount, currency, payment_method, payment_date, reference_code, notes, recorded_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        receiptNumber,
        Number(body.customerId),
        body.jobId ? Number(body.jobId) : null,
        Number(body.amount || 0),
        body.currency || "USD",
        body.paymentMethod || "Bank Transfer",
        body.paymentDate || new Date().toISOString().slice(0, 10),
        body.referenceCode || null,
        body.notes || null,
        user.id
      );

    logAudit({
      user,
      action: "RECORD_PAYMENT",
      entityType: "financial_payment",
      entityId: Number(res.lastInsertRowid),
      details: { receiptNumber, amount: body.amount, currency: body.currency },
    });
    recordLifecycleEvent({
      customerId: Number(body.customerId),
      jobId: body.jobId ? Number(body.jobId) : null,
      stage: "Payment",
      title: `Payment Recorded (${receiptNumber})`,
      details: `${body.currency || "USD"} ${Number(body.amount || 0).toFixed(2)} via ${body.paymentMethod || "Bank Transfer"}`,
      actorName: user.fullName,
    });
    return NextResponse.json({ id: Number(res.lastInsertRowid), receiptNumber }, { status: 201 });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

export async function PATCH(req: NextRequest) {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user || (!hasPermission(user, "customers.manage") && !hasPermission(user, "finance.manage"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { jobId, status, supervisorNotes } = await req.json();
  const db = getDb();
  const completedDate = status === "Work Done" ? new Date().toISOString().slice(0, 10) : null;

  db.prepare(
    `UPDATE client_jobs
     SET status = COALESCE(?, status),
         completed_date = CASE WHEN ? IS NOT NULL THEN ? ELSE completed_date END,
         supervisor_notes = COALESCE(?, supervisor_notes),
         updated_at = datetime('now')
     WHERE id = ?`
  ).run(status ?? null, completedDate, completedDate, supervisorNotes ?? null, Number(jobId));

  const jobRow = db.prepare("SELECT customer_id, job_number, title FROM client_jobs WHERE id = ?").get(Number(jobId)) as
    | { customer_id: number; job_number: string; title: string }
    | undefined;
  logAudit({ user, action: "UPDATE_CLIENT_JOB", entityType: "client_job", entityId: jobId, details: { status } });
  if (jobRow && status) {
    recordLifecycleEvent({
      customerId: jobRow.customer_id,
      jobId: Number(jobId),
      stage: status === "Work Done" ? "Executed" : status === "In Progress" ? "In Progress" : "Scheduled",
      title: `${jobRow.job_number} marked as ${status}`,
      details: supervisorNotes || jobRow.title,
      actorName: user.fullName,
    });
  }
  return NextResponse.json({ ok: true });
}
