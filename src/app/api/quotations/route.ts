import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser, hasPermission, logAudit } from "@/lib/auth";
import { dispatchNotification } from "@/lib/notifications";
import { sendBrandedEmail, buildEmailWrapper } from "@/lib/email";
import { sendWhatsAppMessage } from "@/lib/whatsapp";
import { provisionClientPortalAccount } from "@/lib/portal-provisioning";
import { getCompanySettings } from "@/lib/data";
import { generateQuotationPdf } from "@/lib/pdf";
import { recordLifecycleEvent } from "@/lib/lifecycle";
import {
  hasCloudDb,
  createCloudQuotation,
  listCloudQuotations,
  updateCloudWorkflowRequest,
} from "@/lib/neon-workflow";

const itemSchema = z.object({
  description: z.string().trim().min(2, "Each line item needs a description.").max(300),
  quantity: z.coerce.number().positive("Quantity must be at least 1."),
  unit: z.string().trim().max(40).default("Service"),
  unitPrice: z.coerce.number().min(0, "Unit price cannot be negative."),
});

const createQuoteSchema = z.object({
  serviceRequestId: z.coerce.number().optional().nullable(),
  customerId: z.coerce.number().optional().nullable(),
  customerName: z.string().trim().min(2, "Customer name is required.").max(150),
  customerCompany: z.string().trim().max(150).optional().default(""),
  customerEmail: z.string().trim().email("Please enter a valid customer email.").optional().or(z.literal("")),
  customerPhone: z.string().trim().max(40).optional().default(""),
  customerAddress: z.string().trim().max(250).optional().default(""),
  serviceDescription: z.string().trim().min(3, "Service description is required.").max(500),
  currency: z.enum(["USD", "LRD"]).default("USD"),
  discountAmount: z.coerce.number().min(0).default(0),
  taxRate: z.coerce.number().min(0).max(100).default(0),
  paymentTerms: z.string().trim().max(250).default("Net 15 days upon invoice"),
  serviceDuration: z.string().trim().max(150).default("As agreed in service schedule"),
  validUntil: z.string().trim().optional().default(""),
  termsAndConditions: z
    .string()
    .trim()
    .max(2000)
    .default("All services are subject to site inspection and Ecogreen standard operating terms."),
  approvedBy: z.string().trim().max(120).optional().default(""),
  status: z.enum(["Draft", "Sent", "Accepted", "Rejected"]).default("Sent"),
  items: z.array(itemSchema).min(1, "Add at least one line item."),
});

export async function GET() {
  try {
    ensureSeeded();
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    if (user.roleSlug === "customer") {
      if (hasCloudDb()) {
        const cloudQuotes = await listCloudQuotations({ roleSlug: "customer", email: user.email });
        return NextResponse.json({ quotations: cloudQuotes });
      }
      const db = getDb();
      const cust = db.prepare("SELECT id FROM customers WHERE user_id = ?").get(user.id) as { id: number } | undefined;
      const rows = db
        .prepare(
          `SELECT * FROM quotations
           WHERE (customer_id = ? OR LOWER(customer_email) = LOWER(?)) AND status != 'Draft'
           ORDER BY created_at DESC`
        )
        .all(cust?.id ?? -1, user.email) as Record<string, unknown>[];
      const itemsStmt = db.prepare("SELECT * FROM quotation_items WHERE quotation_id = ? ORDER BY sort_order ASC");
      return NextResponse.json({
        quotations: rows.map((q) => ({ ...q, items: itemsStmt.all(Number(q.id)) })),
      });
    }

    if (!hasPermission(user, "quotations.view") && !hasPermission(user, "dashboard.view")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (hasCloudDb()) {
      const cloudQuotes = await listCloudQuotations({ roleSlug: user.roleSlug });
      return NextResponse.json({ quotations: cloudQuotes });
    }

    const db = getDb();
    const rows = db.prepare("SELECT * FROM quotations ORDER BY created_at DESC").all() as Record<string, unknown>[];
    const itemsStmt = db.prepare("SELECT * FROM quotation_items WHERE quotation_id = ? ORDER BY sort_order ASC");
    return NextResponse.json({
      quotations: rows.map((q) => ({ ...q, items: itemsStmt.all(Number(q.id)) })),
    });
  } catch (err) {
    console.error("GET /api/quotations error:", err);
    return NextResponse.json({ error: "Failed to load quotations." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    ensureSeeded();
    const user = await getSessionUser();
    if (
      !user ||
      (!hasPermission(user, "quotations.manage") &&
        !hasPermission(user, "workflow.ceo") &&
        !hasPermission(user, "inquiries.manage"))
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = createQuoteSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        { error: firstIssue?.message || "Invalid quotation data.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const db = getDb();
    const d = parsed.data;
    const subtotal = Number(d.items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0).toFixed(2));
    const taxable = Math.max(0, subtotal - d.discountAmount);
    const taxAmount = Number(((taxable * d.taxRate) / 100).toFixed(2));
    const totalAmount = Number((taxable + taxAmount).toFixed(2));

    const year = new Date().getFullYear();
    const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
    const countRow = db.prepare("SELECT COUNT(*) as c FROM quotations").get() as { c: number };
    const quoteNumber = `QT-${year}-${String(countRow.c + 1).padStart(4, "0")}-${rand}`;

    const normalizedItems = d.items.map((i) => ({
      description: i.description,
      quantity: i.quantity,
      unit: i.unit || "Service",
      unit_price: i.unitPrice,
      line_total: Number((i.quantity * i.unitPrice).toFixed(2)),
    }));

    // Auto-provision Client Portal account whenever quote is approved & sent
    let creds: Awaited<ReturnType<typeof provisionClientPortalAccount>> | null = null;
    if (d.status === "Sent") {
      creds = await provisionClientPortalAccount({
        fullName: d.customerName,
        companyName: d.customerCompany || null,
        email: d.customerEmail || null,
        phone: d.customerPhone || null,
        whatsapp: d.customerPhone || null,
        location: d.customerAddress || null,
      });
    }

    // Check if serviceRequestId exists in local SQLite before referencing it (avoids FK failure when request only exists in Neon Postgres)
    let localServiceRequestId: number | null = null;
    if (d.serviceRequestId && d.serviceRequestId > 0) {
      const existsLocal = db
        .prepare("SELECT id FROM service_requests WHERE id = ?")
        .get(d.serviceRequestId) as { id: number } | undefined;
      if (existsLocal) {
        localServiceRequestId = existsLocal.id;
      }
    }

    // Auto-link or create customer record in local SQLite
    let resolvedCustomerId = creds?.customerId ?? (d.customerId || null);
    if (!resolvedCustomerId && d.customerEmail) {
      const existingCust = db
        .prepare("SELECT id FROM customers WHERE LOWER(email) = LOWER(?)")
        .get(d.customerEmail) as { id: number } | undefined;
      if (existingCust) {
        resolvedCustomerId = existingCust.id;
      } else {
        const portalUser = db
          .prepare("SELECT id FROM users WHERE LOWER(email) = LOWER(?)")
          .get(d.customerEmail) as { id: number } | undefined;
        const createdCust = db
          .prepare(
            `INSERT INTO customers (user_id, full_name, company_name, customer_type, email, phone, address)
             VALUES (?, ?, ?, 'Corporate', ?, ?, ?)`
          )
          .run(
            portalUser?.id ?? null,
            d.customerName,
            d.customerCompany || null,
            d.customerEmail,
            d.customerPhone || "",
            d.customerAddress || null
          );
        resolvedCustomerId = Number(createdCust.lastInsertRowid);
      }
    }

    // 1. Insert into local SQLite
    const res = db
      .prepare(
        `INSERT INTO quotations (
          quotation_number, service_request_id, customer_id, customer_name, customer_company,
          customer_email, customer_phone, customer_address, service_description, currency,
          subtotal, discount_amount, tax_rate, tax_amount, total_amount, payment_terms,
          service_duration, valid_until, terms_and_conditions, approved_by, status, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        quoteNumber,
        localServiceRequestId,
        resolvedCustomerId,
        d.customerName,
        d.customerCompany || null,
        d.customerEmail || creds?.email || null,
        d.customerPhone || null,
        d.customerAddress || null,
        d.serviceDescription,
        d.currency,
        subtotal,
        d.discountAmount,
        d.taxRate,
        taxAmount,
        totalAmount,
        d.paymentTerms,
        d.serviceDuration,
        d.validUntil || null,
        d.termsAndConditions,
        d.approvedBy || user.fullName,
        d.status,
        user.id
      );

    let quotationId = Number(res.lastInsertRowid);
    const insertItem = db.prepare(
      `INSERT INTO quotation_items (quotation_id, description, quantity, unit, unit_price, line_total, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    d.items.forEach((item, idx) => {
      insertItem.run(
        quotationId,
        item.description,
        item.quantity,
        item.unit,
        item.unitPrice,
        item.quantity * item.unitPrice,
        idx
      );
    });

    db.prepare(
      "INSERT INTO quotation_revisions (quotation_id, revision_number, snapshot_json, change_note, created_by) VALUES (?, 1, ?, 'Initial quotation created', ?)"
    ).run(quotationId, JSON.stringify({ ...d, subtotal, taxAmount, totalAmount }), user.id);

    if (localServiceRequestId) {
      const newSrStatus = d.status === "Sent" ? "Quotation Sent" : "Quotation Prepared";
      db.prepare(
        "UPDATE service_requests SET status = ?, customer_id = COALESCE(customer_id, ?), updated_at = datetime('now') WHERE id = ?"
      ).run(newSrStatus, resolvedCustomerId, localServiceRequestId);
    }

    // 2. Persist permanently to Neon Postgres so Issued Quotations, PDF download & Client Portal work across all Vercel lambdas
    if (hasCloudDb()) {
      const cloudQuote = await createCloudQuotation({
        quotationNumber: quoteNumber,
        serviceRequestId: d.serviceRequestId || null,
        customerName: d.customerName,
        customerCompany: d.customerCompany || null,
        customerEmail: d.customerEmail || null,
        customerPhone: d.customerPhone || null,
        customerAddress: d.customerAddress || null,
        serviceDescription: d.serviceDescription,
        currency: d.currency,
        subtotal,
        discountAmount: d.discountAmount,
        taxRate: d.taxRate,
        taxAmount,
        totalAmount,
        paymentTerms: d.paymentTerms,
        serviceDuration: d.serviceDuration,
        validUntil: d.validUntil || null,
        termsAndConditions: d.termsAndConditions,
        approvedBy: d.approvedBy || user.fullName,
        status: d.status,
        items: normalizedItems,
        portalEmail: creds?.email || d.customerEmail || null,
      });
      if (cloudQuote) {
        quotationId = cloudQuote.id;
      }
    }

    // 3. Send Branded Email (with PDF + Auto-Generated Login) & WhatsApp Message
    let emailStatus = "Not Sent (Draft)";
    let whatsappStatus = "Not Sent (Draft)";
    let whatsappDirectUrl: string | null = null;
    let whatsappMessage = "";

    if (d.status === "Sent") {
      const settings = getCompanySettings();
      const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://eco-green-iota.vercel.app").replace(/\/$/, "");
      const formattedTotal = `${d.currency} ${totalAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}`;

      whatsappMessage = [
        `Hello ${d.customerName},`,
        `Your official EcoGreen quotation has been APPROVED!`,
        ``,
        `Quotation #: ${quoteNumber}`,
        `Service: ${d.serviceDescription}`,
        `Total Amount: ${formattedTotal}`,
        `Payment Terms: ${d.paymentTerms}`,
        creds ? `` : "",
        creds ? `--- YOUR CLIENT PORTAL LOGIN ---` : "",
        creds ? `Portal URL: ${creds.loginUrl}` : "",
        creds ? `Email / Login: ${creds.email}` : "",
        creds
          ? creds.password
            ? `Password: ${creds.password}`
            : `Password: Use your existing EcoGreen portal password`
          : "",
        ``,
        `Sign in to download your PDF, accept the quote, and track your work stage by stage.`,
      ]
        .filter((line) => line !== "")
        .join("\n");

      const waRes = await sendWhatsAppMessage({
        toPhone: d.customerPhone,
        message: whatsappMessage,
        templateCode: "quotation_sent",
        dedupKey: `qt-wa-${quoteNumber}`,
      });
      whatsappStatus = waRes.status;
      whatsappDirectUrl = waRes.directUrl;

      if (d.customerEmail) {
        const pdfBytes = await generateQuotationPdf({
          quotationNumber: quoteNumber,
          issuedDate: new Date().toISOString().slice(0, 10),
          validUntil: d.validUntil || null,
          currency: d.currency,
          customerName: d.customerName,
          customerCompany: d.customerCompany || null,
          customerEmail: d.customerEmail,
          customerPhone: d.customerPhone || null,
          customerAddress: d.customerAddress || null,
          serviceDescription: d.serviceDescription,
          items: d.items.map((i) => ({
            description: i.description,
            quantity: i.quantity,
            unit: i.unit,
            unitPrice: i.unitPrice,
            lineTotal: i.quantity * i.unitPrice,
          })),
          subtotal,
          discountAmount: d.discountAmount,
          taxRate: d.taxRate,
          taxAmount,
          totalAmount,
          paymentTerms: d.paymentTerms,
          serviceDuration: d.serviceDuration,
          termsAndConditions: d.termsAndConditions,
          approvedBy: d.approvedBy || user.fullName,
          company: {
            legalName: settings.legal_name,
            address: settings.address,
            phonePrimary: settings.phone_primary,
            phoneSecondary: settings.phone_secondary,
            emailGeneral: settings.email_general,
            operatingHours: settings.operating_hours,
          },
        });

        const itemsRows = d.items
          .map(
            (i) =>
              `<tr><td style="padding:6px; border-bottom:1px solid #EEF3EF;">${i.description}</td><td style="padding:6px; border-bottom:1px solid #EEF3EF;">${i.quantity} ${i.unit}</td><td style="padding:6px; border-bottom:1px solid #EEF3EF; text-align:right; font-weight:600;">${d.currency} ${(i.quantity * i.unitPrice).toFixed(2)}</td></tr>`
          )
          .join("");

        const loginBox = creds
          ? `
            <div style="background:#F5F8F4; border:1px solid #176B3A; padding:16px; margin:18px 0;">
              <p style="margin:0 0 8px 0; font-size:12px; font-weight:700; text-transform:uppercase; color:#103D2B;">
                Your Client Portal Login Details
              </p>
              <p style="margin:4px 0; font-size:13px;"><strong>Portal URL:</strong> <a href="${creds.loginUrl}" style="color:#176B3A;">${creds.loginUrl}</a></p>
              <p style="margin:4px 0; font-size:13px;"><strong>Login Email:</strong> ${creds.email}</p>
              <p style="margin:4px 0; font-size:13px;"><strong>Password:</strong> ${
                creds.password
                  ? `<code style="background:#ffffff; border:1px solid #DDE5DF; padding:2px 6px; font-weight:700;">${creds.password}</code>`
                  : "Use your existing EcoGreen portal password"
              }</p>
            </div>
          `
          : "";

        const mailRes = await sendBrandedEmail({
          to: d.customerEmail,
          subject: `Approved EcoGreen Quotation ${quoteNumber} & Your Client Portal Login`,
          templateCode: "quotation_sent",
          dedupKey: `qt-sent-${quoteNumber}`,
          attachment: {
            filename: `${quoteNumber}.pdf`,
            contentBase64: Buffer.from(pdfBytes).toString("base64"),
          },
          html: buildEmailWrapper(
            `Your EcoGreen Quotation Is Ready (${quoteNumber})`,
            `
              <p>Dear ${d.customerName},</p>
              <p>Warm greetings from <strong>ECO-GREEN Environmental &amp; Waste Solutions Inc.</strong> Your official quotation for <strong>${d.serviceDescription}</strong> has been reviewed and approved by <strong>${d.approvedBy || user.fullName}</strong>.</p>
              <table style="width:100%; border-collapse:collapse; margin: 14px 0; font-size: 13px;">
                <thead><tr style="background:#F5F8F4;"><th style="padding:6px; text-align:left;">Item</th><th style="padding:6px; text-align:left;">Qty</th><th style="padding:6px; text-align:right;">Total</th></tr></thead>
                <tbody>${itemsRows}</tbody>
              </table>
              <p style="font-size:16px; color:#176B3A;"><strong>Total Approved Amount: ${formattedTotal}</strong></p>
              <p style="font-size:12px; color:#68756D;">Payment Terms: ${d.paymentTerms} &bull; Duration: ${d.serviceDuration}</p>
              ${loginBox}
              <p style="margin-top:18px;">
                <a href="${siteUrl}/login" style="background:#176B3A; color:#ffffff; padding:11px 20px; text-decoration:none; font-weight:600; display:inline-block;">
                  Sign In, Accept Quote &amp; Track Progress
                </a>
              </p>
              <p style="font-size:12px; color:#68756D;">The official PDF quotation (${quoteNumber}.pdf) is also attached to this email.</p>
            `
          ),
        });
        emailStatus = mailRes.status;
      } else {
        emailStatus = "No Email Provided (Portal login created for WhatsApp)";
      }

      // Sync approved price & quotation number back to cloud_service_requests if linked
      if (hasCloudDb() && d.serviceRequestId && d.serviceRequestId > 0) {
        await updateCloudWorkflowRequest({
          id: d.serviceRequestId,
          actorName: user.fullName,
          actorRole: user.roleName,
          action: "ceo_set_price",
          ceoPrice: totalAmount,
          ceoCurrency: d.currency,
          ceoNotes: d.paymentTerms,
          quotationNumber: quoteNumber,
          portalEmail: creds?.email || d.customerEmail || undefined,
          portalUserCreated: Boolean(creds),
          deliverySummary: `Email: ${emailStatus} | WhatsApp: ${waRes.sent ? "Sent via API" : "Direct Link Ready"}`,
        }).catch(() => {});
      }

      dispatchNotification({
        title: `Quotation ${quoteNumber} Approved & Sent`,
        message: `Quotation ${quoteNumber} (${formattedTotal}) approved for ${d.customerName} and published to Client Portal.`,
        link: "/admin?tab=quotations",
        dedupKey: `qt-inapp-${quoteNumber}`,
      });
    }

    logAudit({
      user,
      action: "CREATE_QUOTATION",
      entityType: "quotation",
      entityId: quotationId,
      details: { quoteNumber, totalAmount, currency: d.currency, emailStatus },
    });
    recordLifecycleEvent({
      customerId: resolvedCustomerId,
      serviceRequestId: localServiceRequestId,
      stage: d.status === "Sent" ? "Approved" : "Quoted",
      title: `Quotation ${quoteNumber} ${d.status === "Sent" ? "Approved & Sent" : "Prepared"}`,
      details: `${d.currency} ${totalAmount.toFixed(2)} — ${d.serviceDescription}`,
      actorName: user.fullName,
    });

    return NextResponse.json(
      {
        id: quotationId,
        quotationNumber: quoteNumber,
        totalAmount,
        emailStatus,
        whatsappStatus,
        whatsappDirectUrl,
        whatsappMessage,
        credentials: creds
          ? {
              email: creds.email,
              password: creds.password,
              isNewAccount: creds.isNewAccount,
              loginUrl: creds.loginUrl,
            }
          : null,
        portalVisible: d.status === "Sent",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/quotations error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not generate quotation. Please check all fields." },
      { status: 500 }
    );
  }
}
