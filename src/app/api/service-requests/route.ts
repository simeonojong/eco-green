import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser, hasPermission, logAudit } from "@/lib/auth";
import { dispatchNotification, checkRateLimit } from "@/lib/notifications";
import { sendBrandedEmail, buildEmailWrapper } from "@/lib/email";
import { getCompanySettings } from "@/lib/data";
import { recordLifecycleEvent } from "@/lib/lifecycle";
import {
  hasCloudDb,
  createCloudServiceRequest,
  listCloudServiceRequests,
} from "@/lib/neon-workflow";

const requestSchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your full name.").max(120),
  companyName: z.string().trim().max(150).optional().default(""),
  customerType: z.string().trim().min(2).max(60).default("Residential"),
  phone: z.string().trim().min(6, "Please enter a valid phone number.").max(40),
  email: z.string().trim().email("Please enter a valid email address.").optional().or(z.literal("")),
  whatsapp: z.string().trim().max(40).optional().default(""),
  serviceName: z.string().trim().min(2, "Please select a service.").max(150),
  serviceId: z.coerce.number().optional(),
  propertyType: z.string().trim().min(2).max(100),
  propertyLocation: z.string().trim().min(2, "Please enter your property location.").max(200),
  estimatedSize: z.string().trim().max(100).optional().default(""),
  preferredDate: z.string().trim().max(40).optional().default(""),
  serviceFrequency: z.string().trim().min(2).max(80).default("One-time service"),
  additionalRequirements: z.string().trim().max(2500).optional().default(""),
  preferredContactMethod: z.string().trim().min(2).max(40).default("WhatsApp"),
  sourceForm: z.string().trim().max(80).optional().default(""),
  isCorporateContract: z
    .union([z.boolean(), z.string()])
    .optional()
    .transform((v) => v === true || v === "true" || v === "1"),
  websiteHoneypot: z.string().optional().default(""),
});

function generateRefNumber(db: ReturnType<typeof getDb>): string {
  const year = new Date().getFullYear();
  const row = db.prepare("SELECT COUNT(*) as c FROM service_requests").get() as { c: number };
  const seq = String(row.c + 1).padStart(4, "0");
  const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `ECO-${year}-${seq}-${rand}`;
}

export async function GET(req: NextRequest) {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getDb();
  const status = req.nextUrl.searchParams.get("status");
  const q = req.nextUrl.searchParams.get("q");

  if (user.roleSlug === "customer") {
    if (hasCloudDb()) {
      const cloudRows = await listCloudServiceRequests({ roleSlug: "customer", email: user.email });
      return NextResponse.json({ requests: cloudRows });
    }
    const cust = db.prepare("SELECT id FROM customers WHERE user_id = ?").get(user.id) as { id: number } | undefined;
    const rows = db
      .prepare(
        `SELECT * FROM service_requests
         WHERE customer_id = ? OR LOWER(email) = LOWER(?)
         ORDER BY created_at DESC`
      )
      .all(cust?.id ?? -1, user.email);
    return NextResponse.json({ requests: rows });
  }

  if (!hasPermission(user, "inquiries.view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (hasCloudDb()) {
    const cloudRows = await listCloudServiceRequests({
      status,
      q,
      roleSlug: user.roleSlug,
    });
    return NextResponse.json({ requests: cloudRows });
  }

  let sql = `
    SELECT sr.*, u.full_name as assigned_name
    FROM service_requests sr
    LEFT JOIN users u ON sr.assigned_to = u.id
    WHERE 1=1
  `;
  const params: (string | number)[] = [];
  if (status && status !== "All") {
    sql += " AND sr.status = ?";
    params.push(status);
  }
  if (q) {
    sql += " AND (sr.reference_number LIKE ? OR sr.full_name LIKE ? OR sr.company_name LIKE ? OR sr.service_name LIKE ? OR sr.phone LIKE ?)";
    const like = `%${q}%`;
    params.push(like, like, like, like, like);
  }
  sql += " ORDER BY sr.created_at DESC";

  const requests = db.prepare(sql).all(...params);
  return NextResponse.json({ requests });
}

export async function POST(req: NextRequest) {
  try {
    ensureSeeded();
    const ip = req.headers.get("x-forwarded-for") || "local";
    if (!checkRateLimit(`quote:${ip}`, 10, 60_000)) {
      return NextResponse.json({ error: "Too many requests. Please wait a moment and try again." }, { status: 429 });
    }

    const contentType = req.headers.get("content-type") || "";
    let payload: Record<string, unknown> = {};
    const uploadedFiles: File[] = [];

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      for (const [k, v] of formData.entries()) {
        if (v instanceof File && v.size > 0) {
          uploadedFiles.push(v);
        } else if (typeof v === "string") {
          payload[k] = v;
        }
      }
    } else {
      payload = await req.json();
    }

    const parsed = requestSchema.safeParse(payload);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        {
          error: firstIssue?.message || "Please complete all required fields accurately.",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    // Honeypot spam trap
    if (parsed.data.websiteHoneypot) {
      return NextResponse.json({ referenceNumber: "ECO-FILTERED", ok: true }, { status: 201 });
    }

    const db = getDb();
    const sessionUser = await getSessionUser();
    const d = parsed.data;
    let customerId: number | null = null;
    if (sessionUser?.roleSlug === "customer") {
      const c = db.prepare("SELECT id FROM customers WHERE user_id = ?").get(sessionUser.id) as { id: number } | undefined;
      customerId = c?.id ?? null;
    } else if (d.email) {
      const existingCust = db
        .prepare("SELECT id FROM customers WHERE LOWER(email) = LOWER(?)")
        .get(d.email) as { id: number } | undefined;
      customerId = existingCust?.id ?? null;
    }

    const refNumber = generateRefNumber(db);

    const result = db
      .prepare(
        `INSERT INTO service_requests (
          reference_number, customer_id, full_name, company_name, customer_type,
          phone, email, whatsapp, service_id, service_name, property_type,
          property_location, estimated_size, preferred_date, service_frequency,
          additional_requirements, preferred_contact_method, is_corporate_contract, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'New Inquiry')`
      )
      .run(
        refNumber,
        customerId,
        d.fullName,
        d.companyName || null,
        d.customerType,
        d.phone,
        d.email || null,
        d.whatsapp || null,
        d.serviceId || null,
        d.serviceName,
        d.propertyType,
        d.propertyLocation,
        d.estimatedSize || null,
        d.preferredDate || null,
        d.serviceFrequency,
        d.additionalRequirements || null,
        d.preferredContactMethod,
        d.isCorporateContract ? 1 : 0
      );

    const requestId = Number(result.lastInsertRowid);

    // Persist permanently to Neon Postgres so Receptionist, Technicians & CEO always see it across all Vercel instances
    const sourceFormLabel =
      d.sourceForm ||
      (d.isCorporateContract
        ? "Corporate Proposal Form"
        : d.additionalRequirements?.toLowerCase().includes("assessment")
          ? "Site Assessment Form"
          : "Quotation Form");

    if (hasCloudDb()) {
      await createCloudServiceRequest({
        referenceNumber: refNumber,
        sourceForm: sourceFormLabel,
        fullName: d.fullName,
        companyName: d.companyName,
        customerType: d.customerType,
        phone: d.phone,
        email: d.email,
        whatsapp: d.whatsapp,
        serviceName: d.serviceName,
        propertyType: d.propertyType,
        propertyLocation: d.propertyLocation,
        estimatedSize: d.estimatedSize,
        preferredDate: d.preferredDate,
        serviceFrequency: d.serviceFrequency,
        additionalRequirements: d.additionalRequirements,
        preferredContactMethod: d.preferredContactMethod,
        isCorporateContract: Boolean(d.isCorporateContract),
      });
    }

    // Save private attachments securely (max 5MB each)
    if (uploadedFiles.length > 0) {
      const uploadDir = process.env.VERCEL
        ? "/tmp/ecogreen-uploads/requests"
        : path.resolve(process.cwd(), "data", "uploads", "requests");
      fs.mkdirSync(uploadDir, { recursive: true });
      const insertAtt = db.prepare(
        "INSERT INTO request_attachments (service_request_id, file_name, file_path, mime_type, file_size) VALUES (?, ?, ?, ?, ?)"
      );
      for (const file of uploadedFiles.slice(0, 5)) {
        if (file.size > 5 * 1024 * 1024) continue;
        const safeName = `${refNumber}-${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
        const dest = path.join(uploadDir, safeName);
        const buf = Buffer.from(await file.arrayBuffer());
        fs.writeFileSync(dest, buf);
        insertAtt.run(requestId, file.name, dest, file.type || "application/octet-stream", file.size);
      }
    }

    dispatchNotification({
      title: `New ${d.isCorporateContract ? "Corporate " : ""}Quotation Request (${refNumber})`,
      message: `${d.fullName}${d.companyName ? ` (${d.companyName})` : ""} requested ${d.serviceName} at ${d.propertyLocation}.`,
      link: "/admin?tab=inquiries",
      dedupKey: `sr-${refNumber}`,
    });

    const settings = getCompanySettings();
    const teamEmail = settings.email_quotations || settings.email_general;
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

    // 1. Automatically email the Ecogreen team
    if (teamEmail) {
      await sendBrandedEmail({
        to: teamEmail,
        subject: `New Quotation Request ${refNumber} — ${d.serviceName}`,
        templateCode: "team_new_inquiry",
        dedupKey: `team-sr-${refNumber}`,
        html: buildEmailWrapper(
          `New Quote Request Received (${refNumber})`,
          `
            <p>A new quotation request has been submitted on the Ecogreen website:</p>
            <table style="width:100%; border-collapse:collapse; margin: 14px 0; font-size: 13px;">
              <tr><td style="padding:6px 0; color:#68756D;">Reference:</td><td style="padding:6px 0; font-weight:700;">${refNumber}</td></tr>
              <tr><td style="padding:6px 0; color:#68756D;">Client:</td><td style="padding:6px 0;">${d.fullName}${d.companyName ? ` (${d.companyName})` : ""}</td></tr>
              <tr><td style="padding:6px 0; color:#68756D;">Phone / Email:</td><td style="padding:6px 0;">${d.phone}${d.email ? ` / ${d.email}` : ""}</td></tr>
              <tr><td style="padding:6px 0; color:#68756D;">Service:</td><td style="padding:6px 0; font-weight:600;">${d.serviceName}</td></tr>
              <tr><td style="padding:6px 0; color:#68756D;">Property &amp; Location:</td><td style="padding:6px 0;">${d.propertyType} — ${d.propertyLocation}</td></tr>
              <tr><td style="padding:6px 0; color:#68756D;">Frequency:</td><td style="padding:6px 0;">${d.serviceFrequency}</td></tr>
            </table>
            ${d.additionalRequirements ? `<p><strong>Notes:</strong> ${d.additionalRequirements}</p>` : ""}
            <p style="margin-top:18px;">
              <a href="${siteUrl}/admin" style="background:#176B3A; color:#ffffff; padding:10px 18px; text-decoration:none; font-weight:600; display:inline-block;">
                Review &amp; Approve in Admin Dashboard
              </a>
            </p>
          `
        ),
      });
    }

    // 2. Automatically email the customer confirmation
    if (d.email) {
      await sendBrandedEmail({
        to: d.email,
        subject: `Ecogreen Inquiry Confirmation — ${refNumber}`,
        templateCode: "inquiry_received",
        dedupKey: `cust-sr-${refNumber}`,
        html: buildEmailWrapper(
          `We Received Your Request (${refNumber})`,
          `
            <p>Dear ${d.fullName},</p>
            <p>Thank you for contacting <strong>ECO-GREEN Environmental &amp; Waste Solutions Inc.</strong> Your quotation request for <strong>${d.serviceName}</strong> at <strong>${d.propertyLocation}</strong> has been received.</p>
            <p><strong>Reference Number:</strong> ${refNumber}</p>
            <p>Our operations team is reviewing your request and will prepare your formal quotation. Once approved, your quotation will be sent directly to this email and will also be available in your <a href="${siteUrl}/portal" style="color:#176B3A; font-weight:600;">Ecogreen Client Portal</a>.</p>
            <p style="font-size:12px; color:#68756D;">Please note: This confirmation is not a final price or confirmed appointment until reviewed and approved by Ecogreen management.</p>
          `
        ),
      });
    }

    logAudit({
      user: sessionUser,
      action: "CREATE_SERVICE_REQUEST",
      entityType: "service_request",
      entityId: requestId,
      details: { referenceNumber: refNumber, serviceName: d.serviceName },
      ipAddress: ip,
    });
    recordLifecycleEvent({
      customerId,
      serviceRequestId: requestId,
      stage: "Created",
      title: `Service Request Submitted (${refNumber})`,
      details: `${d.serviceName} at ${d.propertyLocation}`,
      actorName: d.fullName,
    });

    return NextResponse.json(
      {
        id: requestId,
        referenceNumber: refNumber,
        message:
          "Your inquiry has been received. Please note this is not yet a confirmed appointment or final price — our operations team will review your request and follow up to schedule an assessment.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Service request error:", err);
    return NextResponse.json({ error: "Could not submit your request. Please try again." }, { status: 500 });
  }
}
