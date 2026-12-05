import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser, hasPermission, logAudit } from "@/lib/auth";
import { dispatchNotification } from "@/lib/notifications";
import { sendBrandedEmail, buildEmailWrapper } from "@/lib/email";
import { getCompanySettings } from "@/lib/data";
import { generateQuotationPdf } from "@/lib/pdf";
import { recordLifecycleEvent } from "@/lib/lifecycle";

const itemSchema = z.object({
  description: z.string().min(2).max(300),
  quantity: z.coerce.number().positive(),
  unit: z.string().max(40).default("Service"),
  unitPrice: z.coerce.number().min(0),
});

const createQuoteSchema = z.object({
  serviceRequestId: z.coerce.number().optional().nullable(),
  customerId: z.coerce.number().optional().nullable(),
  customerName: z.string().min(2).max(150),
  customerCompany: z.string().max(150).optional().default(""),
  customerEmail: z.string().email().optional().or(z.literal("")),
  customerPhone: z.string().max(40).optional().default(""),
  customerAddress: z.string().max(250).optional().default(""),
  serviceDescription: z.string().min(3).max(500),
  currency: z.enum(["USD", "LRD"]).default("USD"),
  discountAmount: z.coerce.number().min(0).default(0),
  taxRate: z.coerce.number().min(0).max(100).default(0),
  paymentTerms: z.string().max(250).default("Net 15 days upon invoice"),
  serviceDuration: z.string().max(150).default("As agreed in service schedule"),
  validUntil: z.string().optional().default(""),
  termsAndConditions: z
    .string()
    .max(2000)
    .default("All services are subject to site inspection and Ecogreen standard operating terms."),
  approvedBy: z.string().max(120).optional().default(""),
  status: z.enum(["Draft", "Sent", "Accepted", "Rejected"]).default("Draft"),
  items: z.array(itemSchema).min(1),
});

export async function GET() {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getDb();

  if (user.roleSlug === "customer") {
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

  if (!hasPermission(user, "quotations.view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const rows = db.prepare("SELECT * FROM quotations ORDER BY created_at DESC").all() as Record<string, unknown>[];
  const itemsStmt = db.prepare("SELECT * FROM quotation_items WHERE quotation_id = ? ORDER BY sort_order ASC");
  return NextResponse.json({
    quotations: rows.map((q) => ({ ...q, items: itemsStmt.all(Number(q.id)) })),
  });
}

export async function POST(req: NextRequest) {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "quotations.manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = createQuoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid quotation data.", details: parsed.error.flatten() }, { status: 400 });
  }

  const db = getDb();
  const d = parsed.data;
  const subtotal = d.items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
  const taxable = Math.max(0, subtotal - d.discountAmount);
  const taxAmount = Number(((taxable * d.taxRate) / 100).toFixed(2));
  const totalAmount = Number((taxable + taxAmount).toFixed(2));

  const year = new Date().getFullYear();
  const countRow = db.prepare("SELECT COUNT(*) as c FROM quotations").get() as { c: number };
  const quoteNumber = `QT-${year}-${String(countRow.c + 1).padStart(4, "0")}`;

  // Auto-link or create customer record by email so the quote is immediately visible in Client Portal
  let resolvedCustomerId = d.customerId || null;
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
      d.serviceRequestId || null,
      resolvedCustomerId,
      d.customerName,
      d.customerCompany || null,
      d.customerEmail || null,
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

  const quotationId = Number(res.lastInsertRowid);
  const insertItem = db.prepare(
    `INSERT INTO quotation_items (quotation_id, description, quantity, unit, unit_price, line_total, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  d.items.forEach((item, idx) => {
    insertItem.run(quotationId, item.description, item.quantity, item.unit, item.unitPrice, item.quantity * item.unitPrice, idx);
  });

  // Revision 1 snapshot
  db.prepare(
    "INSERT INTO quotation_revisions (quotation_id, revision_number, snapshot_json, change_note, created_by) VALUES (?, 1, ?, 'Initial quotation created', ?)"
  ).run(quotationId, JSON.stringify({ ...d, subtotal, taxAmount, totalAmount }), user.id);

  if (d.serviceRequestId) {
    const newSrStatus = d.status === "Sent" ? "Quotation Sent" : "Quotation Prepared";
    db.prepare(
      "UPDATE service_requests SET status = ?, customer_id = COALESCE(customer_id, ?), updated_at = datetime('now') WHERE id = ?"
    ).run(newSrStatus, resolvedCustomerId, d.serviceRequestId);
  }

  let emailStatus = "Not Sent (Draft)";
  if (d.status === "Sent" && d.customerEmail) {
    const settings = getCompanySettings();
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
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

    const mailRes = await sendBrandedEmail({
      to: d.customerEmail,
      subject: `Approved Ecogreen Quotation ${quoteNumber}`,
      templateCode: "quotation_sent",
      dedupKey: `qt-sent-${quoteNumber}`,
      attachment: {
        filename: `${quoteNumber}.pdf`,
        contentBase64: Buffer.from(pdfBytes).toString("base64"),
      },
      html: buildEmailWrapper(
        `Your Ecogreen Quotation Is Ready (${quoteNumber})`,
        `
          <p>Dear ${d.customerName},</p>
          <p>Your quotation for <strong>${d.serviceDescription}</strong> has been reviewed and approved by <strong>${d.approvedBy || user.fullName}</strong>.</p>
          <table style="width:100%; border-collapse:collapse; margin: 14px 0; font-size: 13px;">
            <thead><tr style="background:#F5F8F4;"><th style="padding:6px; text-align:left;">Item</th><th style="padding:6px; text-align:left;">Qty</th><th style="padding:6px; text-align:right;">Total</th></tr></thead>
            <tbody>${itemsRows}</tbody>
          </table>
          <p style="font-size:15px;"><strong>Total Amount: ${d.currency} ${totalAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}</strong></p>
          <p style="font-size:12px; color:#68756D;">Payment Terms: ${d.paymentTerms} &bull; Duration: ${d.serviceDuration}</p>
          <p style="margin-top:18px;">
            <a href="${siteUrl}/portal" style="background:#176B3A; color:#ffffff; padding:10px 18px; text-decoration:none; font-weight:600; display:inline-block;">
              View &amp; Accept in Client Portal
            </a>
          </p>
          <p style="font-size:12px; color:#68756D;">The official PDF quotation (${quoteNumber}.pdf) is also attached to this email.</p>
        `
      ),
    });
    emailStatus = mailRes.status;

    dispatchNotification({
      title: `Quotation ${quoteNumber} Approved & Sent`,
      message: `Quotation ${quoteNumber} (${d.currency} ${totalAmount.toFixed(2)}) approved for ${d.customerName} and published to Client Portal.`,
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
    serviceRequestId: d.serviceRequestId || null,
    stage: d.status === "Sent" ? "Approved" : "Quoted",
    title: `Quotation ${quoteNumber} ${d.status === "Sent" ? "Approved & Sent" : "Prepared"}`,
    details: `${d.currency} ${totalAmount.toFixed(2)} — ${d.serviceDescription}`,
    actorName: user.fullName,
  });

  return NextResponse.json(
    { id: quotationId, quotationNumber: quoteNumber, totalAmount, emailStatus, portalVisible: d.status === "Sent" },
    { status: 201 }
  );
}
