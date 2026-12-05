import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser, hasPermission, logAudit } from "@/lib/auth";
import { dispatchNotification } from "@/lib/notifications";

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
      d.customerId || null,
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
    db.prepare("UPDATE service_requests SET status = ?, updated_at = datetime('now') WHERE id = ?").run(
      newSrStatus,
      d.serviceRequestId
    );
  }

  if (d.status === "Sent" && d.customerEmail) {
    dispatchNotification({
      title: `Quotation ${quoteNumber} Issued`,
      message: `Quotation ${quoteNumber} (${d.currency} ${totalAmount.toFixed(2)}) prepared for ${d.customerName}.`,
      link: "/admin?tab=quotations",
      dedupKey: `qt-sent-${quoteNumber}`,
      recipientEmail: d.customerEmail,
      templateCode: "quotation_sent",
      subject: `Ecogreen Quotation ${quoteNumber}`,
    });
  }

  logAudit({
    user,
    action: "CREATE_QUOTATION",
    entityType: "quotation",
    entityId: quotationId,
    details: { quoteNumber, totalAmount, currency: d.currency },
  });

  return NextResponse.json({ id: quotationId, quotationNumber: quoteNumber, totalAmount }, { status: 201 });
}
