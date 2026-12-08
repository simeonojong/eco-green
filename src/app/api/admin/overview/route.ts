import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser, hasPermission } from "@/lib/auth";
import {
  hasCloudDb,
  listCloudServiceRequests,
  listCloudPayments,
  listCloudQuotations,
  listCloudContactMessages,
  listCloudJobApplications,
  listCloudWorkflowHistory,
} from "@/lib/neon-workflow";

export async function GET() {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "dashboard.view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const db = getDb();
  const unreadNotifications = db
    .prepare("SELECT * FROM notifications WHERE user_id = ? AND is_read = 0 ORDER BY created_at DESC LIMIT 10")
    .all(user.id);

  // Use Neon Postgres as the unified live source of truth when configured
  if (hasCloudDb()) {
    const [requests, payments, quotations, messages, applications, history] = await Promise.all([
      listCloudServiceRequests(),
      listCloudPayments(),
      listCloudQuotations(),
      listCloudContactMessages(),
      listCloudJobApplications(),
      listCloudWorkflowHistory(),
    ]);

    const totalInquiries = requests.length;
    const newInquiries = requests.filter(
      (r) => r.workflow_stage === "Pending Receptionist Review" || r.status === "New Inquiry"
    ).length;
    const pendingQuotations = requests.filter(
      (r) =>
        r.workflow_stage === "Pending CEO Pricing" ||
        r.workflow_stage === "Approved for Technicians & CEO Pricing" ||
        (r.workflow_stage === "Priced & Quotation Sent" && r.client_decision !== "Accepted")
    ).length;
    const acceptedQuotations = requests.filter(
      (r) =>
        r.client_decision === "Accepted" ||
        r.payment_status === "Paid" ||
        r.payment_status === "Partial" ||
        r.workflow_stage === "Quote Accepted" ||
        r.workflow_stage === "Payment Confirmed" ||
        r.workflow_stage === "Work Scheduled" ||
        r.workflow_stage === "In Field Execution" ||
        r.workflow_stage === "Completed"
    ).length;
    const scheduledServices = requests.filter((r) => r.workflow_stage === "Work Scheduled").length;
    const inProgressServices = requests.filter((r) => r.workflow_stage === "In Field Execution").length;
    const completedServices = requests.filter((r) => r.workflow_stage === "Completed" || r.status === "Completed").length;

    const uniqueClients = new Set(
      requests.map((r) => (r.portal_email || r.email || r.phone || r.full_name).trim().toLowerCase())
    );
    const totalCustomers = uniqueClients.size;
    const unreadMessages = messages.filter((m) => m.status === "New" || m.status === "Unread").length;
    const openApplications = applications.filter((a) => a.status === "New" || a.status === "Shortlisted").length;

    const conversionRate =
      totalInquiries > 0 ? Number(((acceptedQuotations / totalInquiries) * 100).toFixed(1)) : 0;

    // Live Financial Analytics
    const totalBilledUsd = Number(
      requests
        .filter((r) => r.ceo_price !== null && (r.ceo_currency || "USD") === "USD")
        .reduce((s, r) => s + Number(r.ceo_price || 0), 0)
        .toFixed(2)
    );
    const totalCollectedUsd = Number(
      payments
        .filter((p) => (p.currency || "USD") === "USD")
        .reduce((s, p) => s + Number(p.amount || 0), 0)
        .toFixed(2)
    );
    const totalBalanceUsd = Number(
      requests
        .filter((r) => r.ceo_price !== null && (r.ceo_currency || "USD") === "USD")
        .reduce((s, r) => s + Math.max(0, Number(r.ceo_price || 0) - Number(r.amount_paid || 0)), 0)
        .toFixed(2)
    );
    const collectionRate =
      totalBilledUsd > 0 ? Math.min(100, Number(((totalCollectedUsd / totalBilledUsd) * 100).toFixed(1))) : 0;

    // Pipeline Funnel Analytics
    const pipelineFunnel = [
      {
        stage: "1. New Requests",
        count: requests.filter((r) => r.workflow_stage === "Pending Receptionist Review").length,
      },
      {
        stage: "2. Site Assessments",
        count: requests.filter((r) => r.workflow_stage === "Assessment Assigned").length,
      },
      {
        stage: "3. Quote Approval",
        count: requests.filter(
          (r) =>
            r.workflow_stage === "Pending CEO Pricing" ||
            r.workflow_stage === "Approved for Technicians & CEO Pricing" ||
            r.workflow_stage === "Priced & Quotation Sent" ||
            r.workflow_stage === "Quote Accepted"
        ).length,
      },
      {
        stage: "4. Payment Confirmed",
        count: requests.filter((r) => r.workflow_stage === "Payment Confirmed").length,
      },
      {
        stage: "5. Field Execution",
        count: requests.filter(
          (r) => r.workflow_stage === "Work Scheduled" || r.workflow_stage === "In Field Execution"
        ).length,
      },
      {
        stage: "6. Completed",
        count: completedServices,
      },
    ];

    // Most Requested Services
    const serviceCounts = new Map<string, number>();
    for (const r of requests) {
      serviceCounts.set(r.service_name, (serviceCounts.get(r.service_name) || 0) + 1);
    }
    const mostRequestedServices = Array.from(serviceCounts.entries())
      .map(([service_name, count]) => ({ service_name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    // Revenue by Payment Method
    const methodTotals = new Map<string, { method: string; amount: number; count: number }>();
    for (const p of payments) {
      const m = p.payment_method || "Other";
      const cur = methodTotals.get(m) || { method: m, amount: 0, count: 0 };
      cur.amount = Number((cur.amount + Number(p.amount || 0)).toFixed(2));
      cur.count += 1;
      methodTotals.set(m, cur);
    }
    const revenueByMethod = Array.from(methodTotals.values()).sort((a, b) => b.amount - a.amount);

    // Monthly Trends
    const monthCounts = new Map<string, number>();
    for (const r of requests) {
      const m = String(r.created_at).slice(0, 7);
      monthCounts.set(m, (monthCounts.get(m) || 0) + 1);
    }
    const monthlyTrends = Array.from(monthCounts.entries())
      .map(([month, inquiries]) => ({ month, inquiries }))
      .sort((a, b) => a.month.localeCompare(b.month));

    const recentInquiries = requests.slice(0, 6).map((r) => ({
      id: r.id,
      reference_number: r.reference_number,
      full_name: r.full_name,
      company_name: r.company_name,
      service_name: r.service_name,
      status: r.workflow_stage,
      payment_status: r.payment_status,
      ceo_price: r.ceo_price,
      ceo_currency: r.ceo_currency,
      created_at: r.created_at,
    }));

    const reqById = new Map(requests.map((r) => [r.id, r]));
    const recentPayments = payments.slice(0, 6).map((p) => {
      const req = reqById.get(p.request_id);
      return {
        id: p.id,
        receipt_number: p.receipt_number,
        customer_name: req?.full_name || p.customer_email || "Client",
        service_name: req?.service_name || "Service",
        amount: Number(p.amount || 0),
        currency: p.currency,
        payment_method: p.payment_method,
        payment_date: p.payment_date,
      };
    });

    return NextResponse.json({
      cloudConnected: true,
      metrics: {
        totalInquiries,
        newInquiries,
        pendingQuotations,
        acceptedQuotations,
        issuedQuotations: quotations.length,
        scheduledServices,
        inProgressServices,
        completedServices,
        totalCustomers,
        unreadMessages,
        openApplications,
        conversionRate,
        totalBilledUsd,
        totalCollectedUsd,
        totalBalanceUsd,
        collectionRate,
        totalPaymentsCount: payments.length,
      },
      pipelineFunnel,
      revenueByMethod,
      mostRequestedServices,
      monthlyTrends,
      recentInquiries,
      recentPayments,
      recentActivity: history.slice(0, 8),
      unreadNotifications,
    });
  }

  // Fallback to local SQLite when DATABASE_URL is absent
  const count = (sql: string) => (db.prepare(sql).get() as { c: number }).c;

  const totalInquiries = count("SELECT COUNT(*) as c FROM service_requests");
  const newInquiries = count("SELECT COUNT(*) as c FROM service_requests WHERE status = 'New Inquiry'");
  const pendingQuotations = count("SELECT COUNT(*) as c FROM quotations WHERE status IN ('Draft', 'Sent')");
  const acceptedQuotations = count("SELECT COUNT(*) as c FROM quotations WHERE status = 'Accepted'");
  const scheduledServices = count("SELECT COUNT(*) as c FROM appointments WHERE status = 'Scheduled'");
  const completedServices = count("SELECT COUNT(*) as c FROM service_requests WHERE status = 'Completed'");
  const totalCustomers = count("SELECT COUNT(*) as c FROM customers");
  const unreadMessages = count("SELECT COUNT(*) as c FROM contact_messages WHERE status = 'Unread'");
  const openApplications = count("SELECT COUNT(*) as c FROM job_applications WHERE status IN ('New', 'Shortlisted')");

  const acceptedOrCompleted = count(
    "SELECT COUNT(*) as c FROM service_requests WHERE status IN ('Accepted', 'Service Scheduled', 'Completed')"
  );
  const conversionRate = totalInquiries > 0 ? Number(((acceptedOrCompleted / totalInquiries) * 100).toFixed(1)) : 0;

  const mostRequestedServices = db
    .prepare(
      `SELECT service_name, COUNT(*) as count
       FROM service_requests
       GROUP BY service_name
       ORDER BY count DESC
       LIMIT 6`
    )
    .all();

  const monthlyTrends = db
    .prepare(
      `SELECT substr(created_at, 1, 7) as month, COUNT(*) as inquiries
       FROM service_requests
       GROUP BY substr(created_at, 1, 7)
       ORDER BY month ASC
       LIMIT 12`
    )
    .all();

  const recentInquiries = db
    .prepare(
      `SELECT id, reference_number, full_name, company_name, service_name, status, created_at
       FROM service_requests
       ORDER BY created_at DESC
       LIMIT 6`
    )
    .all();

  return NextResponse.json({
    cloudConnected: false,
    metrics: {
      totalInquiries,
      newInquiries,
      pendingQuotations,
      acceptedQuotations,
      scheduledServices,
      inProgressServices: 0,
      completedServices,
      totalCustomers,
      unreadMessages,
      openApplications,
      conversionRate,
      totalBilledUsd: 0,
      totalCollectedUsd: 0,
      totalBalanceUsd: 0,
      collectionRate: 0,
      totalPaymentsCount: 0,
    },
    pipelineFunnel: [],
    revenueByMethod: [],
    mostRequestedServices,
    monthlyTrends,
    recentInquiries,
    recentPayments: [],
    recentActivity: [],
    unreadNotifications,
  });
}
