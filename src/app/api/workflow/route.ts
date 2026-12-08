import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser, hasPermission, logAudit } from "@/lib/auth";
import {
  hasCloudDb,
  getCloudServiceRequestById,
  listCloudServiceRequests,
  updateCloudWorkflowRequest,
  recordCloudPayment,
  deleteCloudPayment,
  listCloudPayments,
  listCloudWorkflowHistory,
  listCloudContactMessages,
  updateCloudContactMessageStatus,
  listCloudJobApplications,
  updateCloudJobApplicationStatus,
} from "@/lib/neon-workflow";
import { sendBrandedEmail, buildEmailWrapper } from "@/lib/email";
import { sendWhatsAppMessage } from "@/lib/whatsapp";
import { provisionClientPortalAccount } from "@/lib/portal-provisioning";

const workflowActionSchema = z.object({
  action: z.enum([
    "receptionist_assign_assessment",
    "receptionist_approve_tech_and_ceo",
    "receptionist_send_to_ceo",
    "technician_complete_assessment",
    "technician_start_job",
    "technician_complete_job",
    "ceo_set_price",
    "record_payment",
    "delete_payment",
    "schedule_work",
    "update_work_progress",
    "send_followup",
    "update_contact_status",
    "update_career_status",
  ]),
  id: z.coerce.number().int().positive(),
  assignedTeam: z.string().max(150).optional(),
  assessmentDate: z.string().max(60).optional(),
  scheduledWorkDate: z.string().max(60).optional(),
  receptionistNotes: z.string().max(2000).optional(),
  assessmentFindings: z.string().max(3000).optional(),
  ceoPrice: z.coerce.number().nonnegative().optional(),
  ceoCurrency: z.enum(["USD", "LRD"]).optional().default("USD"),
  ceoNotes: z.string().max(2000).optional(),
  resetPortalPassword: z.boolean().optional().default(false),
  paymentAmount: z.coerce.number().positive().optional(),
  paymentCurrency: z.enum(["USD", "LRD"]).optional().default("USD"),
  paymentMethod: z.string().max(80).optional().default("Bank Transfer"),
  paymentDate: z.string().max(40).optional(),
  paymentReference: z.string().max(120).optional(),
  paymentNotes: z.string().max(1000).optional(),
  paymentId: z.coerce.number().int().positive().optional(),
  workProgress: z.coerce.number().min(0).max(100).optional(),
  followupMessage: z.string().max(2000).optional(),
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
    const [requests, history, payments, contactMessages, jobApplications] = await Promise.all([
      listCloudServiceRequests({ roleSlug: user.roleSlug }),
      listCloudWorkflowHistory(),
      listCloudPayments(),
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
          r.workflow_stage === "Payment Confirmed" ||
          r.workflow_stage === "Work Scheduled" ||
          r.workflow_stage === "In Field Execution"
      ).length,
      ceoQueue: requests.filter(
        (r) =>
          r.workflow_stage === "Pending Receptionist Review" ||
          r.workflow_stage === "Pending CEO Pricing" ||
          r.workflow_stage === "Approved for Technicians & CEO Pricing" ||
          r.workflow_stage === "Priced & Quotation Sent" ||
          r.workflow_stage === "Quote Accepted" ||
          r.workflow_stage === "Payment Confirmed"
      ).length,
      activeWorkQueue: requests.filter(
        (r) =>
          r.payment_status === "Paid" ||
          r.payment_status === "Partial" ||
          r.workflow_stage === "Payment Confirmed" ||
          r.workflow_stage === "Work Scheduled" ||
          r.workflow_stage === "In Field Execution" ||
          r.workflow_stage === "Completed"
      ).length,
      contactMessages: contactMessages.filter((m) => m.status === "New").length,
      jobApplications: jobApplications.filter((a) => a.status === "New").length,
    };

    return NextResponse.json({
      cloudEnabled: true,
      roleSlug: user.roleSlug,
      requests,
      history,
      payments,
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
    payments: [],
    contactMessages,
    jobApplications,
    technicians,
    counts: {
      receptionistQueue: requests.length,
      technicianQueue: 0,
      ceoQueue: requests.length,
      activeWorkQueue: 0,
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
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://eco-green-iota.vercel.app").replace(/\/$/, "");

  // Role-based permission checks
  if (
    (d.action === "receptionist_assign_assessment" ||
      d.action === "receptionist_approve_tech_and_ceo" ||
      d.action === "receptionist_send_to_ceo") &&
    !isSuper &&
    !hasPermission(user, "workflow.receptionist") &&
    !hasPermission(user, "inquiries.manage")
  ) {
    return NextResponse.json({ error: "Receptionist or inquiry permission required." }, { status: 403 });
  }

  if (
    (d.action === "technician_complete_assessment" ||
      d.action === "technician_start_job" ||
      d.action === "update_work_progress" ||
      d.action === "schedule_work" ||
      d.action === "technician_complete_job") &&
    !isSuper &&
    !hasPermission(user, "workflow.technician") &&
    !hasPermission(user, "workflow.receptionist") &&
    !hasPermission(user, "appointments.manage")
  ) {
    return NextResponse.json({ error: "Operations or Technician permission required." }, { status: 403 });
  }

  if (
    (d.action === "ceo_set_price" || d.action === "record_payment" || d.action === "delete_payment") &&
    !isSuper &&
    !hasPermission(user, "workflow.ceo") &&
    !hasPermission(user, "workflow.receptionist") &&
    !hasPermission(user, "quotations.manage") &&
    !hasPermission(user, "inquiries.manage")
  ) {
    return NextResponse.json({ error: "Quote approval or finance permission required." }, { status: 403 });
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

  if (!hasCloudDb()) {
    return NextResponse.json(
      { error: "Cloud database (DATABASE_URL) is not configured in this environment." },
      { status: 503 }
    );
  }

  // 1A. DELETE / VOID PAYMENT
  if (d.action === "delete_payment") {
    const pid = d.paymentId || d.id;
    const deleted = await deleteCloudPayment({
      paymentId: pid,
      actorName: user.fullName,
      actorRole: user.roleName,
    });
    if (!deleted) {
      return NextResponse.json({ error: "Payment receipt not found." }, { status: 404 });
    }
    logAudit({
      user,
      action: "WORKFLOW_DELETE_PAYMENT",
      entityType: "cloud_payment",
      entityId: pid,
      details: {
        receiptNumber: deleted.deletedPayment.receipt_number,
        amount: deleted.deletedPayment.amount,
        newPaymentStatus: deleted.request.payment_status,
      },
    });
    return NextResponse.json({
      ok: true,
      deletedPayment: deleted.deletedPayment,
      request: deleted.request,
    });
  }

  // 1B. RECORD PAYMENT & NOTIFY CLIENT
  if (d.action === "record_payment") {
    if (!d.paymentAmount || d.paymentAmount <= 0) {
      return NextResponse.json({ error: "Please enter a valid payment amount." }, { status: 400 });
    }
    const result = await recordCloudPayment({
      requestId: d.id,
      amount: d.paymentAmount,
      currency: d.paymentCurrency || "USD",
      paymentMethod: d.paymentMethod || "Bank Transfer",
      paymentDate: d.paymentDate || new Date().toISOString().slice(0, 10),
      referenceCode: d.paymentReference,
      notes: d.paymentNotes,
      actorName: user.fullName,
      actorRole: user.roleName,
    });
    if (!result) {
      return NextResponse.json({ error: "Request not found." }, { status: 404 });
    }

    const { payment, request: updated } = result;
    const balance = Math.max(0, Number(updated.ceo_price || 0) - Number(updated.amount_paid || 0));
    const waText = [
      `Hello ${updated.full_name},`,
      `EcoGreen has confirmed your payment for ${updated.service_name} (${updated.reference_number}).`,
      `Receipt #: ${payment.receipt_number}`,
      `Amount Paid: ${payment.currency} ${Number(payment.amount).toLocaleString("en-US", { minimumFractionDigits: 2 })}`,
      `Payment Status: ${updated.payment_status}${balance > 0 ? ` (Balance: ${updated.ceo_currency} ${balance.toFixed(2)})` : ""}`,
      `Current Stage: ${updated.workflow_stage}`,
      `Track your live work progress here: ${siteUrl}/portal`,
    ].join("\n");

    const clientPhone = updated.whatsapp || updated.phone;
    const waRes = await sendWhatsAppMessage({
      toPhone: clientPhone,
      message: waText,
      templateCode: "payment_confirmed",
      dedupKey: `pay-wa-${payment.receipt_number}`,
    });

    let emailStatus = "No Email Provided";
    const recipientEmail = updated.email || updated.portal_email;
    if (recipientEmail && !recipientEmail.endsWith("@portal.ecogreenliberia.com")) {
      const mailRes = await sendBrandedEmail({
        to: recipientEmail,
        subject: `EcoGreen Payment Receipt ${payment.receipt_number} — ${updated.service_name}`,
        templateCode: "payment_confirmed",
        dedupKey: `pay-email-${payment.receipt_number}`,
        html: buildEmailWrapper(
          `Payment Confirmed (${payment.receipt_number})`,
          `
            <p>Dear ${updated.full_name},</p>
            <p>Thank you! We have received and confirmed your payment for <strong>${updated.service_name}</strong> (${updated.reference_number}).</p>
            <table style="width:100%; border-collapse:collapse; margin:14px 0; font-size:13px;">
              <tr><td style="padding:6px 0; color:#68756D;">Receipt Number:</td><td style="padding:6px 0; font-weight:700;">${payment.receipt_number}</td></tr>
              <tr><td style="padding:6px 0; color:#68756D;">Amount Paid:</td><td style="padding:6px 0; font-weight:700; color:#176B3A;">${payment.currency} ${Number(payment.amount).toLocaleString("en-US", { minimumFractionDigits: 2 })}</td></tr>
              <tr><td style="padding:6px 0; color:#68756D;">Method:</td><td style="padding:6px 0;">${payment.payment_method}</td></tr>
              <tr><td style="padding:6px 0; color:#68756D;">Payment Status:</td><td style="padding:6px 0; font-weight:700;">${updated.payment_status}</td></tr>
              <tr><td style="padding:6px 0; color:#68756D;">Remaining Balance:</td><td style="padding:6px 0;">${updated.ceo_currency} ${balance.toLocaleString("en-US", { minimumFractionDigits: 2 })}</td></tr>
            </table>
            <p>You can continue tracking our field team's progress stage by stage in your Client Portal:</p>
            <p style="margin-top:16px;">
              <a href="${siteUrl}/portal" style="background:#176B3A; color:#ffffff; padding:10px 18px; text-decoration:none; font-weight:600; display:inline-block;">
                Track Work Progress in Portal
              </a>
            </p>
          `
        ),
      });
      emailStatus = mailRes.status;
    }

    logAudit({
      user,
      action: "WORKFLOW_RECORD_PAYMENT",
      entityType: "service_request",
      entityId: d.id,
      details: { receiptNumber: payment.receipt_number, amount: payment.amount, paymentStatus: updated.payment_status },
    });

    return NextResponse.json({
      request: updated,
      payment,
      delivery: {
        emailStatus,
        whatsappStatus: waRes.status,
        whatsappDirectUrl: waRes.directUrl,
        whatsappMessage: waText,
      },
    });
  }

  // 2. APPROVE QUOTE & AUTO-PROVISION PORTAL LOGIN + SEND EMAIL & WHATSAPP
  if (d.action === "ceo_set_price") {
    if (d.ceoPrice === undefined || Number.isNaN(d.ceoPrice)) {
      return NextResponse.json({ error: "Please enter an approved price." }, { status: 400 });
    }
    const existing = await getCloudServiceRequestById(d.id);
    if (!existing) {
      return NextResponse.json({ error: "Request not found." }, { status: 404 });
    }

    const year = new Date().getFullYear();
    const quotationNumber = existing.quotation_number || `QT-${year}-${String(d.id).padStart(4, "0")}`;

    // Auto-generate persistent Client Portal login account (Neon Postgres + SQLite)
    const creds = await provisionClientPortalAccount({
      fullName: existing.full_name,
      companyName: existing.company_name,
      email: existing.email,
      phone: existing.phone,
      whatsapp: existing.whatsapp,
      location: existing.property_location,
      customerType: existing.customer_type,
      resetPassword: Boolean(d.resetPortalPassword),
    });

    const formattedPrice = `${d.ceoCurrency} ${Number(d.ceoPrice).toLocaleString("en-US", { minimumFractionDigits: 2 })}`;

    // Build WhatsApp message with Quotation + Auto-Generated Login Details
    const waLines = [
      `Hello ${existing.full_name},`,
      `Your EcoGreen quotation has been APPROVED!`,
      ``,
      `Quotation #: ${quotationNumber}`,
      `Reference #: ${existing.reference_number}`,
      `Service: ${existing.service_name}`,
      `Location: ${existing.property_location}`,
      `Approved Price: ${formattedPrice}`,
      d.ceoNotes ? `Notes / Terms: ${d.ceoNotes}` : "",
      ``,
      `--- YOUR CLIENT PORTAL LOGIN ---`,
      `Portal URL: ${creds.loginUrl}`,
      `Email / Login: ${creds.email}`,
      creds.password
        ? `Password: ${creds.password}`
        : `Password: Use your existing EcoGreen portal password`,
      ``,
      `Sign in to accept your quote, view receipts, and track your work stage by stage until completion.`,
    ].filter((line) => line !== "");
    const waMessage = waLines.join("\n");

    const clientPhone = existing.whatsapp || existing.phone;
    const waRes = await sendWhatsAppMessage({
      toPhone: clientPhone,
      message: waMessage,
      templateCode: "quotation_approved_with_login",
      dedupKey: `ceo-quote-wa-${quotationNumber}-${Date.now()}`,
    });

    // Send Branded Email with Quotation + Auto-Generated Login Details
    let emailStatus = "No Email Provided (Portal login created for WhatsApp)";
    if (existing.email) {
      const mailRes = await sendBrandedEmail({
        to: existing.email,
        subject: `EcoGreen Approved Quotation ${quotationNumber} & Your Client Portal Login`,
        templateCode: "quotation_sent",
        dedupKey: `ceo-quote-${quotationNumber}-${Date.now()}`,
        html: buildEmailWrapper(
          `Your Official EcoGreen Quotation (${quotationNumber})`,
          `
            <p>Dear ${existing.full_name},</p>
            <p>Your request (<strong>${existing.reference_number}</strong>) for <strong>${existing.service_name}</strong> at <strong>${existing.property_location}</strong> has been reviewed and approved by <strong>${user.fullName}</strong>.</p>
            <p style="font-size:18px; font-weight:700; color:#176B3A; margin:14px 0;">Approved Price: ${formattedPrice}</p>
            ${d.ceoNotes ? `<p><strong>Notes &amp; Payment Terms:</strong> ${d.ceoNotes}</p>` : ""}
            <div style="background:#F5F8F4; border:1px solid #176B3A; padding:16px; margin:18px 0;">
              <p style="margin:0 0 8px 0; font-size:12px; font-weight:700; text-transform:uppercase; color:#103D2B;">
                Your Auto-Generated Client Portal Login Details
              </p>
              <p style="margin:4px 0; font-size:13px;"><strong>Portal URL:</strong> <a href="${creds.loginUrl}" style="color:#176B3A;">${creds.loginUrl}</a></p>
              <p style="margin:4px 0; font-size:13px;"><strong>Login Email:</strong> ${creds.email}</p>
              <p style="margin:4px 0; font-size:13px;"><strong>Password:</strong> ${
                creds.password
                  ? `<code style="background:#ffffff; border:1px solid #DDE5DF; padding:2px 6px; font-weight:700;">${creds.password}</code>`
                  : "Use your existing EcoGreen portal password"
              }</p>
            </div>
            <p>Sign in to accept your quotation, confirm payment, and track your job live from stage to stage.</p>
            <p style="margin-top:16px;">
              <a href="${creds.loginUrl}" style="background:#176B3A; color:#ffffff; padding:11px 20px; text-decoration:none; font-weight:600; display:inline-block;">
                Sign In to Client Portal
              </a>
            </p>
          `
        ),
      });
      emailStatus = mailRes.status;
    }

    const deliverySummary = `Email: ${emailStatus} | WhatsApp: ${waRes.sent ? "Sent via API" : "Direct Link Ready"}`;

    const updated = await updateCloudWorkflowRequest({
      id: d.id,
      actorName: user.fullName,
      actorRole: user.roleName,
      action: "ceo_set_price",
      ceoPrice: d.ceoPrice,
      ceoCurrency: d.ceoCurrency,
      ceoNotes: d.ceoNotes,
      quotationNumber,
      portalEmail: creds.email,
      portalUserCreated: true,
      deliverySummary,
    });

    logAudit({
      user,
      action: "WORKFLOW_APPROVE_QUOTE",
      entityType: "service_request",
      entityId: d.id,
      details: { quotationNumber, price: d.ceoPrice, currency: d.ceoCurrency, portalEmail: creds.email, emailStatus, whatsappSent: waRes.sent },
    });

    return NextResponse.json({
      request: updated,
      credentials: {
        email: creds.email,
        password: creds.password,
        isNewAccount: creds.isNewAccount,
        loginUrl: creds.loginUrl,
      },
      delivery: {
        emailStatus,
        whatsappStatus: waRes.status,
        whatsappSent: waRes.sent,
        whatsappDirectUrl: waRes.directUrl,
        whatsappMessage: waMessage,
      },
    });
  }

  // 3. OTHER STAGE TRANSITIONS & FOLLOW-UPS
  const updated = await updateCloudWorkflowRequest({
    id: d.id,
    actorName: user.fullName,
    actorRole: user.roleName,
    action: d.action,
    assignedTeam: d.assignedTeam,
    assessmentDate: d.assessmentDate,
    scheduledWorkDate: d.scheduledWorkDate,
    receptionistNotes: d.receptionistNotes,
    assessmentFindings: d.assessmentFindings,
    workProgress: d.workProgress,
    followupMessage: d.followupMessage,
  });

  if (!updated) {
    return NextResponse.json({ error: "Request not found." }, { status: 404 });
  }

  // Send automatic stage follow-up / work progress notification to client on key stages
  let delivery: { emailStatus?: string; whatsappStatus?: string; whatsappDirectUrl?: string | null; whatsappMessage?: string } | undefined;
  const shouldNotifyClient = [
    "send_followup",
    "schedule_work",
    "technician_start_job",
    "update_work_progress",
    "technician_complete_job",
  ].includes(d.action);

  if (shouldNotifyClient) {
    const customMsg =
      d.followupMessage ||
      d.assessmentFindings ||
      (d.action === "schedule_work"
        ? `Your work has been scheduled${d.scheduledWorkDate ? ` for ${d.scheduledWorkDate}` : ""}${d.assignedTeam ? ` with ${d.assignedTeam}` : ""}.`
        : d.action === "technician_start_job"
          ? "Our EcoGreen field team has started executing your service."
          : d.action === "technician_complete_job"
            ? "Your EcoGreen service has been marked COMPLETED! Thank you for choosing EcoGreen."
            : `Your service progress is now at ${updated.work_progress}%.`);

    const waMessage = [
      `Hello ${updated.full_name},`,
      `EcoGreen Stage Update (${updated.reference_number} — ${updated.service_name}):`,
      `Stage: ${updated.workflow_stage}${updated.work_progress > 0 ? ` (${updated.work_progress}% complete)` : ""}`,
      customMsg,
      `View live status in your Client Portal: ${siteUrl}/portal`,
    ].join("\n");

    const waRes = await sendWhatsAppMessage({
      toPhone: updated.whatsapp || updated.phone,
      message: waMessage,
      templateCode: `stage_${d.action}`,
      dedupKey: `stage-${d.id}-${d.action}-${Date.now()}`,
    });

    let emailStatus = "No Email Provided";
    const recipientEmail = updated.email || updated.portal_email;
    if (recipientEmail && !recipientEmail.endsWith("@portal.ecogreenliberia.com")) {
      const mailRes = await sendBrandedEmail({
        to: recipientEmail,
        subject: `EcoGreen Update: ${updated.workflow_stage} (${updated.reference_number})`,
        templateCode: `stage_${d.action}`,
        dedupKey: `stage-email-${d.id}-${d.action}-${Date.now()}`,
        html: buildEmailWrapper(
          `Service Update: ${updated.workflow_stage}`,
          `
            <p>Dear ${updated.full_name},</p>
            <p>Here is the latest update on your service request <strong>${updated.reference_number}</strong> (${updated.service_name}):</p>
            <p style="background:#F5F8F4; border-left:3px solid #176B3A; padding:12px; font-size:13px;">
              <strong>Stage:</strong> ${updated.workflow_stage}${updated.work_progress > 0 ? ` &bull; <strong>Work Progress:</strong> ${updated.work_progress}%` : ""}<br/>
              ${customMsg}
            </p>
            <p style="margin-top:16px;">
              <a href="${siteUrl}/portal" style="background:#176B3A; color:#ffffff; padding:10px 18px; text-decoration:none; font-weight:600; display:inline-block;">
                Track Live in Client Portal
              </a>
            </p>
          `
        ),
      });
      emailStatus = mailRes.status;
    }

    delivery = {
      emailStatus,
      whatsappStatus: waRes.status,
      whatsappDirectUrl: waRes.directUrl,
      whatsappMessage: waMessage,
    };
  }

  logAudit({
    user,
    action: `WORKFLOW_${d.action.toUpperCase()}`,
    entityType: "service_request",
    entityId: d.id,
    details: { workflow_stage: updated.workflow_stage, work_progress: updated.work_progress },
  });

  return NextResponse.json({ request: updated, delivery });
}
