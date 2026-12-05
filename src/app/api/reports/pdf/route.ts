import { NextRequest, NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser, isStaffRole } from "@/lib/auth";
import { getCompanySettings } from "@/lib/data";

function money(val: number, cur = "USD") {
  const sym = cur === "LRD" ? "LRD " : "$";
  return `${sym}${Number(val || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export async function GET(req: NextRequest) {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const type = req.nextUrl.searchParams.get("type") || "customer_ledger";
  const db = getDb();
  const settings = getCompanySettings();
  const today = new Date().toISOString().slice(0, 10);

  // Enforce RBAC
  if (type !== "customer_ledger" && !isStaffRole(user)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const doc = await PDFDocument.create();
  let page = doc.addPage([595.28, 841.89]); // A4
  const { width, height } = page.getSize();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  const deep = rgb(0.051, 0.149, 0.11); // #0D261C
  const green = rgb(0.09, 0.42, 0.227); // #176B3A
  const dark = rgb(0.12, 0.16, 0.14);
  const muted = rgb(0.41, 0.46, 0.43);
  const light = rgb(0.96, 0.97, 0.96);
  const line = rgb(0.85, 0.89, 0.86);

  let y = height - 115;

  function drawHeader(reportTitle: string, subtitle: string) {
    page.drawRectangle({ x: 0, y: height - 95, width, height: 95, color: deep });
    page.drawText("ECO-GREEN", { x: 40, y: height - 40, size: 19, font: bold, color: rgb(1, 1, 1) });
    page.drawText(settings.legal_name, { x: 40, y: height - 56, size: 8.5, font, color: rgb(0.82, 0.92, 0.85) });
    page.drawText(settings.address, { x: 40, y: height - 70, size: 8, font, color: rgb(0.75, 0.85, 0.78) });

    page.drawText(reportTitle, { x: width - 255, y: height - 42, size: 11.5, font: bold, color: rgb(0.56, 0.82, 0.42) });
    page.drawText(subtitle, { x: width - 255, y: height - 58, size: 8, font, color: rgb(0.9, 0.95, 0.92) });
    page.drawText(`Generated: ${today}`, { x: width - 255, y: height - 72, size: 8, font, color: rgb(0.75, 0.85, 0.78) });
  }

  function ensureSpace(needed = 50) {
    if (y < needed + 40) {
      page = doc.addPage([595.28, 841.89]);
      y = height - 50;
    }
  }

  function drawSectionTitle(text: string) {
    ensureSpace(45);
    y -= 10;
    page.drawText(text, { x: 40, y, size: 10.5, font: bold, color: green });
    y -= 6;
    page.drawLine({ start: { x: 40, y }, end: { x: width - 40, y }, thickness: 1, color: line });
    y -= 16;
  }

  let filename = `ecogreen-${type}-${today}.pdf`;

  if (type === "customer_ledger") {
    let customerId = Number(req.nextUrl.searchParams.get("customerId") || 0);
    if (!isStaffRole(user)) {
      const own = db.prepare("SELECT id FROM customers WHERE user_id = ?").get(user.id) as { id: number } | undefined;
      customerId = own?.id || 0;
    }
    const cust = db.prepare("SELECT * FROM customers WHERE id = ?").get(customerId) as Record<string, unknown> | undefined;
    if (!cust) return NextResponse.json({ error: "Customer account not found" }, { status: 404 });

    const jobs = db.prepare("SELECT * FROM client_jobs WHERE customer_id = ? ORDER BY created_at DESC").all(customerId) as Record<string, unknown>[];
    const payments = db
      .prepare(
        `SELECT p.*, j.job_number, j.title as job_title FROM financial_payments p
         LEFT JOIN client_jobs j ON p.job_id = j.id
         WHERE p.customer_id = ? ORDER BY p.payment_date DESC`
      )
      .all(customerId) as Record<string, unknown>[];

    const billed = jobs.filter((j) => j.status !== "Cancelled").reduce((s, j) => s + Number(j.contract_amount || 0), 0);
    const paid = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
    const balance = Math.max(0, billed - paid);

    filename = `ecogreen-ledger-${String(cust.company_name || cust.full_name).replace(/[^a-zA-Z0-9]/g, "_")}-${today}.pdf`;
    drawHeader("CLIENT PAYMENT LEDGER", "Official Statement of Jobs & Payments");

    // Client summary card
    page.drawRectangle({ x: 40, y: y - 62, width: width - 80, height: 68, color: light, borderColor: line, borderWidth: 1 });
    page.drawText(String(cust.company_name || cust.full_name), { x: 52, y: y - 16, size: 11, font: bold, color: deep });
    page.drawText(`Contact: ${cust.full_name}  |  ${cust.phone || ""}  |  ${cust.email || ""}`, { x: 52, y: y - 32, size: 8.5, font, color: muted });
    page.drawText(`Total Billed: ${money(billed)}    |    Total Paid: ${money(paid)}    |    Balance Due: ${money(balance)}`, {
      x: 52,
      y: y - 50,
      size: 9.5,
      font: bold,
      color: green,
    });
    y -= 86;

    drawSectionTitle(`JOBS & RETAINERS (${jobs.length})`);
    for (const j of jobs) {
      ensureSpace(35);
      page.drawText(`${j.job_number} — ${String(j.title).slice(0, 42)}`, { x: 42, y, size: 8.5, font: bold, color: dark });
      page.drawText(`${j.status} (${j.job_category})`, { x: 320, y, size: 8, font, color: muted });
      page.drawText(money(Number(j.contract_amount), String(j.currency)), { x: 470, y, size: 8.5, font: bold, color: dark });
      y -= 16;
    }

    drawSectionTitle(`PAYMENT LEDGER (${payments.length})`);
    for (const p of payments) {
      ensureSpace(35);
      page.drawText(`${p.receipt_number}  |  ${p.payment_date}`, { x: 42, y, size: 8.5, font: bold, color: dark });
      page.drawText(`${p.payment_method}${p.job_number ? ` (${p.job_number})` : ""}`, { x: 215, y, size: 8, font, color: muted });
      page.drawText(money(Number(p.amount), String(p.currency)), { x: 470, y, size: 8.5, font: bold, color: green });
      y -= 16;
    }
  } else if (type === "finance_summary") {
    drawHeader("FINANCIAL & COLLECTIONS REPORT", "Executive Revenue & Balance Analysis");
    const jobs = db.prepare("SELECT j.*, c.full_name, c.company_name FROM client_jobs j JOIN customers c ON j.customer_id = c.id ORDER BY j.created_at DESC").all() as Record<string, unknown>[];
    const payments = db.prepare("SELECT p.*, c.full_name, c.company_name FROM financial_payments p JOIN customers c ON p.customer_id = c.id ORDER BY p.payment_date DESC").all() as Record<string, unknown>[];
    const billed = jobs.filter((j) => j.status !== "Cancelled").reduce((s, j) => s + Number(j.contract_amount || 0), 0);
    const collected = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
    const balance = Math.max(0, billed - collected);

    page.drawRectangle({ x: 40, y: y - 46, width: width - 80, height: 52, color: light, borderColor: line, borderWidth: 1 });
    page.drawText(`Total Billed: ${money(billed)}   |   Collected: ${money(collected)}   |   Receivable: ${money(balance)}`, {
      x: 52,
      y: y - 26,
      size: 10,
      font: bold,
      color: deep,
    });
    y -= 68;

    drawSectionTitle(`ALL BILLED JOBS & RETAINERS (${jobs.length})`);
    for (const j of jobs) {
      ensureSpace(30);
      page.drawText(`${j.job_number} — ${String(j.company_name || j.full_name).slice(0, 26)}`, { x: 42, y, size: 8.5, font: bold, color: dark });
      page.drawText(`${String(j.title).slice(0, 30)} (${j.status})`, { x: 230, y, size: 8, font, color: muted });
      page.drawText(money(Number(j.contract_amount), String(j.currency)), { x: 475, y, size: 8.5, font: bold, color: dark });
      y -= 16;
    }

    drawSectionTitle(`RECENT COLLECTIONS (${payments.length})`);
    for (const p of payments) {
      ensureSpace(30);
      page.drawText(`${p.receipt_number} • ${p.payment_date}`, { x: 42, y, size: 8.5, font: bold, color: dark });
      page.drawText(`${String(p.company_name || p.full_name).slice(0, 32)} (${p.payment_method})`, { x: 195, y, size: 8, font, color: muted });
      page.drawText(money(Number(p.amount), String(p.currency)), { x: 475, y, size: 8.5, font: bold, color: green });
      y -= 16;
    }
  } else if (type === "crm_report") {
    drawHeader("CRM & PIPELINE ANALYSIS REPORT", "Service Inquiries & Conversion Summary");
    const reqs = db.prepare("SELECT * FROM service_requests ORDER BY created_at DESC").all() as Record<string, unknown>[];
    const quotes = db.prepare("SELECT * FROM quotations ORDER BY created_at DESC").all() as Record<string, unknown>[];

    page.drawRectangle({ x: 40, y: y - 46, width: width - 80, height: 52, color: light, borderColor: line, borderWidth: 1 });
    page.drawText(`Total Inquiries: ${reqs.length}   |   Quotations Issued: ${quotes.length}`, {
      x: 52,
      y: y - 26,
      size: 10,
      font: bold,
      color: deep,
    });
    y -= 68;

    drawSectionTitle(`SERVICE INQUIRIES (${reqs.length})`);
    for (const r of reqs) {
      ensureSpace(30);
      page.drawText(`${r.reference_number} — ${String(r.full_name).slice(0, 24)}`, { x: 42, y, size: 8.5, font: bold, color: dark });
      page.drawText(String(r.service_name).slice(0, 34), { x: 230, y, size: 8, font, color: muted });
      page.drawText(String(r.status), { x: 455, y, size: 8, font: bold, color: green });
      y -= 16;
    }
  } else {
    // operations_report: full lifecycle + jobs + complaints
    drawHeader("OPERATIONS & LIFECYCLE REPORT", "Jobs, Retainers, Activity & Complaints");
    const events = db.prepare("SELECT * FROM lifecycle_events ORDER BY created_at DESC LIMIT 60").all() as Record<string, unknown>[];
    const complaints = db.prepare("SELECT f.*, c.full_name FROM customer_feedback f LEFT JOIN customers c ON f.customer_id = c.id ORDER BY f.created_at DESC").all() as Record<string, unknown>[];

    drawSectionTitle(`LIFECYCLE ACTIVITY LOG (${events.length})`);
    for (const ev of events) {
      ensureSpace(30);
      page.drawText(`[${ev.stage}] ${String(ev.title).slice(0, 48)}`, { x: 42, y, size: 8.5, font: bold, color: dark });
      page.drawText(`${ev.actor_name} • ${String(ev.created_at).slice(0, 10)}`, { x: 390, y, size: 7.5, font, color: muted });
      y -= 15;
    }

    drawSectionTitle(`CLIENT COMPLAINTS & FEEDBACK (${complaints.length})`);
    for (const c of complaints) {
      ensureSpace(30);
      page.drawText(`[${c.feedback_type}] ${String(c.subject).slice(0, 45)}`, { x: 42, y, size: 8.5, font: bold, color: dark });
      page.drawText(`${c.full_name || "Client"} • ${c.status}`, { x: 395, y, size: 8, font, color: muted });
      y -= 15;
    }
  }

  const pdfBytes = await doc.save();
  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
