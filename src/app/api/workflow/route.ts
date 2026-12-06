import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser, hasPermission, logAudit } from "@/lib/auth";
import {
  hasCloudDb,
  listCloudServiceRequests,
  updateCloudWorkflowRequest,
  listCloudWorkflowHistory,
  listCloudContactMessages,
  updateCloudContactMessageStatus,
  listCloudJobApplications,
  updateCloudJobApplicationStatus,
} from "@/lib/neon-workflow";
import { sendBrandedEmail, buildEmailWrapper } from "@/lib/email";

const workflowActionSchema = z.object({
  action: z.enum([
    "receptionist_assign_assessment",
    "receptionist_approve_tech_and_ceo",
    "receptionist_send_to_ceo",
    "technician_complete_assessment",
    "technician_start_job",
    "technician_complete_job",
    "ceo_set_price",
    "update_contact_status",
    "update_career_status",
  ]),
  id: z.coerce.number().int().positive(),
  assignedTeam: z.string().max(150).optional(),
  assessmentDate: z.string().max(60).optional(),
  receptionistNotes: z.string().max(2000).optional(),
  assessmentFindings: z.string().max(3000).optional(),
  ceoPrice: z.coerce.number().nonnegative().optional(),
  ceoCurrency: z.enum(["USD", "LRD"]).optional().default("USD"),
  ceoNotes: z.string().max(2000).optional(),
  status: z.string().max(80).optional(),
});

export async function GET() {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "dashboard.view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const db = getDb();
  const technicians = db
    .prepare(
      `SELECT u.id, u.full_name, u.email, r.name as role_name, r.slug as role_slug
       FROM users u JOIN roles r ON u.role_id = r.id
       WHERE r.slug IN ('technician', 'operations_officer', 'super_admin') AND u.is_active = 1
       ORDER BY u.full_name ASC`
    )
    .all();

  if (hasCloudDb()) {
    const [requests, history, contactMessages, jobApplications] = await Promise.all([
      listCloudServiceRequests({ roleSlug: user.roleSlug }),
      listCloudWorkflowHistory(),
      hasPermission(user, "messages.manage") ? listCloudContactMessages() : Promise.resolve([]),
      hasPermission(user, "careers.manage") ? listCloudJobApplications() : Promise.resolve([]),
    ]);

    const counts = {
      receptionistQueue: requests.filter((r) => r.workflow_stage === "Pending Receptionist Review").length,
      technicianQueue: requests.filter(
        (r) =>
          r.tech_visible ||
          r.workflow_stage === "Assessment Assigned" ||
          r.workflow_stage === "Approved for Technicians & CEO Pricing" ||
          r.workflow_stage === "In Field Execution"
      ).length,
      ceoQueue: requests.filter(
        (r) =>
          r.workflow_stage === "Pending CEO Pricing" ||
          r.workflow_stage === "Approved for Technicians & CEO Pricing"
      ).length,
      contactMessages: contactMessages.filter((m) => m.status === "New").length,
      jobApplications: jobApplications.filter((a) => a.status === "New").length,
    };

    return NextResponse.json({
      cloudEnabled: true,
      roleSlug: user.roleSlug,
      requests,
      history,
      contactMessages,
      jobApplications,
      technicians,
      counts,
    });
  }

  // Fallback to local SQLite when DATABASE_URL is absent
  const requests = db.prepare("SELECT * FROM service_requests ORDER BY created_at DESC").all();
  const contactMessages = hasPermission(user, "messages.manage")
    ? db.prepare("SELECT * FROM contact_messages ORDER BY created_at DESC").all()
    : [];
  const jobApplications = hasPermission(user, "careers.manage")
    ? db.prepare("SELECT * FROM job_applications ORDER BY created_at DESC").all()
    : [];

  return NextResponse.json({
    cloudEnabled: false,
    roleSlug: user.roleSlug,
    requests,
    history: [],
    contactMessages,
    jobApplications,
    technicians,
    counts: {
      receptionistQueue: requests.length,
      technicianQueue: 0,
      ceoQueue: 0,
      contactMessages: contactMessages.length,
      jobApplications: jobApplications.length,
    },
  });
}

export async function POST(req: NextRequest) {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "dashboard.view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = workflowActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid workflow action payload.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const isSuper = user.roleSlug === "super_admin";

  // Role-based permission checks
  if (
    (d.action === "receptionist_assign_assessment" ||
      d.action === "receptionist_approve_tech_and_ceo" ||
      d.action === "receptionist_send_to_ceo") &&
    !isSuper &&
    !hasPermission(user, "workflow.receptionist") &&
    !hasPermission(user, "inquiries.manage")
  ) {
    return NextResponse.json({ error: "Receptionist permission required." }, { status: 403 });
  }

  if (
    (d.action === "technician_complete_assessment" ||
      d.action === "technician_start_job" ||
      d.action === "technician_complete_job") &&
    !isSuper &&
    !hasPermission(user, "workflow.technician") &&
    !hasPermission(user, "appointments.manage")
  ) {
    return NextResponse.json({ error: "Technician permission required." }, { status: 403 });
  }

  if (
    d.action === "ceo_set_price" &&
    !isSuper &&
    !hasPermission(user, "workflow.ceo") &&
    !hasPermission(user, "quotations.manage")
  ) {
    return NextResponse.json({ error: "CEO / Quotation approval permission required." }, { status: 403 });
  }

  if (d.action === "update_contact_status") {
    if (!isSuper && !hasPermission(user, "messages.manage")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (hasCloudDb()) {
      await updateCloudContactMessageStatus(d.id, d.status || "Reviewed", user.fullName);
    }
    logAudit({ user, action: "WORKFLOW_CONTACT_UPDATE", entityType: "contact_message", entityId: d.id });
    return NextResponse.json({ ok: true });
  }

  if (d.action === "update_career_status") {
    if (!isSuper && !hasPermission(user, "careers.manage")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (hasCloudDb()) {
      await updateCloudJobApplicationStatus(d.id, d.status || "Shortlisted");
    }
    logAudit({ user, action: "WORKFLOW_CAREER_UPDATE", entityType: "job_application", entityId: d.id });
    return NextResponse.json({ ok: true });
  }

  let quotationNumber: string | undefined;
  if (d.action === "ceo_set_price") {
    const year = new Date().getFullYear();
    quotationNumber = `QT-${year}-${String(d.id).padStart(4, "0")}`;
  }

  const updated = await updateCloudWorkflowRequest({
    id: d.id,
    actorName: user.fullName,
    actorRole: user.roleName,
    action: d.action,
    assignedTeam: d.assignedTeam,
    assessmentDate: d.assessmentDate,
    receptionistNotes: d.receptionistNotes,
    assessmentFindings: d.assessmentFindings,
    ceoPrice: d.ceoPrice,
    ceoCurrency: d.ceoCurrency,
    ceoNotes: d.ceoNotes,
    quotationNumber,
  });

  if (!updated) {
    return NextResponse.json({ error: "Request not found." }, { status: 404 });
  }

  // If CEO set a price & customer has an email, email them their approved quotation summary
  if (d.action === "ceo_set_price" && updated.email && d.ceoPrice !== undefined) {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://eco-green-iota.vercel.app";
    await sendBrandedEmail({
      to: updated.email,
      subject: `EcoGreen Official Quotation ${quotationNumber} — ${updated.service_name}`,
      templateCode: "quotation_sent",
      dedupKey: `ceo-quote-${quotationNumber}-${Date.now()}`,
      html: buildEmailWrapper(
        `Your Official EcoGreen Quotation (${quotationNumber})`,
        `
          <p>Dear ${updated.full_name},</p>
          <p>Your request (<strong>${updated.reference_number}</strong>) for <strong>${updated.service_name}</strong> at <strong>${updated.property_location}</strong> has been reviewed and approved by EcoGreen management.</p>
          <p style="font-size:18px; font-weight:700; color:#176B3A;">Approved Price: ${d.ceoCurrency} ${Number(d.ceoPrice).toLocaleString("en-US", { minimumFractionDigits: 2 })}</p>
          ${d.ceoNotes ? `<p><strong>Notes &amp; Terms:</strong> ${d.ceoNotes}</p>` : ""}
          <p>Sign in to your <a href="${siteUrl}/portal" style="color:#176B3A; font-weight:600;">EcoGreen Client Portal</a> or reply to this email to confirm scheduling.</p>
        `
      ),
    });
  }

  logAudit({
    user,
    action: `WORKFLOW_${d.action.toUpperCase()}`,
    entityType: "service_request",
    entityId: d.id,
    details: { workflow_stage: updated.workflow_stage, quotationNumber },
  });

  return NextResponse.json({ request: updated });
}
