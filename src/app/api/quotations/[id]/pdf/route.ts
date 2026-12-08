import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser, hasPermission } from "@/lib/auth";
import { getCompanySettings } from "@/lib/data";
import { generateQuotationPdf } from "@/lib/pdf";
import { hasCloudDb, getCloudQuotationById } from "@/lib/neon-workflow";

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const quotationId = Number(id);
  const db = getDb();

  let quote: Record<string, unknown> | undefined;
  let items: { description: string; quantity: number; unit: string; unit_price: number; line_total: number }[] = [];

  if (hasCloudDb()) {
    const cloudQuote = await getCloudQuotationById(quotationId);
    if (cloudQuote) {
      quote = cloudQuote as unknown as Record<string, unknown>;
      items = (cloudQuote.items || []).map((i) => ({
        description: i.description,
        quantity: Number(i.quantity),
        unit: i.unit || "Service",
        unit_price: Number(i.unit_price),
        line_total: Number(i.line_total),
      }));
    }
  }

  if (!quote) {
    quote = db.prepare("SELECT * FROM quotations WHERE id = ?").get(quotationId) as
      | Record<string, unknown>
      | undefined;
    if (quote) {
      const localItems = db
        .prepare("SELECT * FROM quotation_items WHERE quotation_id = ? ORDER BY sort_order ASC")
        .all(quotationId) as Record<string, unknown>[];
      items = localItems.map((i) => ({
        description: String(i.description),
        quantity: Number(i.quantity),
        unit: String(i.unit || "Service"),
        unit_price: Number(i.unit_price),
        line_total: Number(i.line_total),
      }));
    }
  }

  if (!quote) return NextResponse.json({ error: "Quotation not found" }, { status: 404 });

  if (user.roleSlug === "customer") {
    const cust = db.prepare("SELECT id FROM customers WHERE user_id = ?").get(user.id) as { id: number } | undefined;
    const userEmail = user.email.trim().toLowerCase();
    const owns =
      (cust && quote.customer_id === cust.id) ||
      String(quote.customer_email || "").trim().toLowerCase() === userEmail ||
      String(quote.portal_email || "").trim().toLowerCase() === userEmail;
    if (!owns) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  } else if (!hasPermission(user, "quotations.view") && !hasPermission(user, "dashboard.view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const settings = getCompanySettings();
  const pdfBytes = await generateQuotationPdf({
    quotationNumber: String(quote.quotation_number),
    issuedDate: String(quote.created_at).slice(0, 10),
    validUntil: quote.valid_until ? String(quote.valid_until) : null,
    currency: String(quote.currency),
    customerName: String(quote.customer_name),
    customerCompany: quote.customer_company ? String(quote.customer_company) : null,
    customerEmail: quote.customer_email ? String(quote.customer_email) : null,
    customerPhone: quote.customer_phone ? String(quote.customer_phone) : null,
    customerAddress: quote.customer_address ? String(quote.customer_address) : null,
    serviceDescription: String(quote.service_description),
    items: items.map((i) => ({
      description: i.description,
      quantity: i.quantity,
      unit: i.unit,
      unitPrice: i.unit_price,
      lineTotal: i.line_total,
    })),
    subtotal: Number(quote.subtotal),
    discountAmount: Number(quote.discount_amount),
    taxRate: Number(quote.tax_rate),
    taxAmount: Number(quote.tax_amount),
    totalAmount: Number(quote.total_amount),
    paymentTerms: quote.payment_terms ? String(quote.payment_terms) : null,
    serviceDuration: quote.service_duration ? String(quote.service_duration) : null,
    termsAndConditions: quote.terms_and_conditions ? String(quote.terms_and_conditions) : null,
    approvedBy: quote.approved_by ? String(quote.approved_by) : null,
    company: {
      legalName: settings.legal_name,
      address: settings.address,
      phonePrimary: settings.phone_primary,
      phoneSecondary: settings.phone_secondary,
      emailGeneral: settings.email_general,
      operatingHours: settings.operating_hours,
    },
  });

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${quote.quotation_number}.pdf"`,
    },
  });
}
