import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser, hasPermission } from "@/lib/auth";

export async function GET() {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "dashboard.view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const db = getDb();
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

  const unreadNotifications = db
    .prepare("SELECT * FROM notifications WHERE user_id = ? AND is_read = 0 ORDER BY created_at DESC LIMIT 10")
    .all(user.id);

  return NextResponse.json({
    metrics: {
      totalInquiries,
      newInquiries,
      pendingQuotations,
      acceptedQuotations,
      scheduledServices,
      completedServices,
      totalCustomers,
      unreadMessages,
      openApplications,
      conversionRate,
    },
    mostRequestedServices,
    monthlyTrends,
    recentInquiries,
    unreadNotifications,
  });
}
