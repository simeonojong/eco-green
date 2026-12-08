import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { PDFDocument, PDFImage, StandardFonts, rgb } from "pdf-lib";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser, isStaffRole } from "@/lib/auth";
import { getCompanySettings } from "@/lib/data";
import {
  hasCloudDb,
  listCloudServiceRequests,
  listCloudPayments,
  listCloudQuotations,
  listCloudContactMessages,
  listCloudWorkflowHistory,
} from "@/lib/neon-workflow";

function money(val: number, cur = "USD") {
  const sym = cur === "LRD" ? "LRD " : "$";
  return `${sym}${Number(val || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function safeAscii(input: unknown): string {
  return String(input ?? "")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function GET(req: NextRequest) {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const type = req.nextUrl.searchParams.get("type") || "customer_ledger";
  const db = getDb();
  const settings = getCompanySettings();
  const today = new Date().toISOString().slice(0, 10);

  // Enforce RBAC (clients may download their own ledger or their own payment receipt)
  if (type !== "customer_ledger" && type !== "receipt" && !isStaffRole(user)) {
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

  let logoImg: PDFImage | null = null;
  try {
    const logoPath = path.resolve(process.cwd(), "public", "images", "ecogreen", "logo-mark.png");
    if (fs.existsSync(logoPath)) {
      logoImg = await doc.embedPng(fs.readFileSync(logoPath));
    }
  } catch {
    logoImg = null;
  }

  let y = height - 115;

  function drawHeader(reportTitle: string, subtitle: string) {
    page.drawRectangle({ x: 0, y: height - 95, width, height: 95, color: deep });
    let textX = 40;
    if (logoImg) {
      page.drawRectangle({ x: 36, y: height - 80, width: 50, height: 50, color: rgb(1, 1, 1) });
      page.drawImage(logoImg, { x: 40, y: height - 76, width: 42, height: 42 });
      textX = 96;
    }
    page.drawText("ECO-GREEN", { x: textX, y: height - 38, size: 18, font: bold, color: rgb(1, 1, 1) });
    page.drawText(safeAscii(settings.legal_name), { x: textX, y: height - 53, size: 8, font, color: rgb(0.82, 0.92, 0.85) });
    page.drawText(safeAscii(settings.address), { x: textX, y: height - 66, size: 7.2, font, color: rgb(0.75, 0.85, 0.78) });
    page.drawText(
      safeAscii(`${settings.phone_primary || "+231 888 603603"}  |  ${settings.email_general || "ecogreenlr@gmail.com"}`),
      { x: textX, y: height - 78, size: 7.2, font, color: rgb(0.75, 0.85, 0.78) }
    );

    page.drawText(safeAscii(reportTitle).slice(0, 32), { x: width - 235, y: height - 40, size: 10.5, font: bold, color: rgb(0.56, 0.82, 0.42) });
    page.drawText(safeAscii(subtitle).slice(0, 40), { x: width - 235, y: height - 55, size: 7.8, font, color: rgb(0.9, 0.95, 0.92) });
    page.drawText(`Generated: ${today}  |  By: ${safeAscii(user?.fullName || "Staff").slice(0, 20)}`, {
      x: width - 235,
      y: height - 69,
      size: 7.2,
      font,
      color: rgb(0.75, 0.85, 0.78),
    });
  }

  function ensureSpace(needed = 50) {
    if (y < needed + 45) {
      page = doc.addPage([595.28, 841.89]);
      y = height - 50;
    }
  }

  function drawSectionTitle(text: string) {
    ensureSpace(45);
    y -= 10;
    page.drawText(safeAscii(text), { x: 40, y, size: 10.5, font: bold, color: green });
    y -= 6;
    page.drawLine({ start: { x: 40, y }, end: { x: width - 40, y }, thickness: 1, color: line });
    y -= 16;
  }

  function drawFooterNote() {
    const pages = doc.getPages();
    pages.forEach((p, idx) => {
      p.drawLine({ start: { x: 40, y: 34 }, end: { x: width - 40, y: 34 }, thickness: 0.5, color: line });
      p.drawText(
        `ECO-GREEN Environmental & Waste Solutions Inc. — Official System Document  |  Page ${idx + 1} of ${pages.length}`,
        { x: 40, y: 20, size: 7.5, font, color: muted }
      );
    });
  }

  let filename = `ecogreen-${type}-${today}.pdf`;

  // Load live Neon Postgres datasets when configured
  const useCloud = hasCloudDb();
  const [cloudRequests, cloudPayments, cloudQuotations, cloudMessages, cloudHistory] = useCloud
    ? await Promise.all([
        listCloudServiceRequests(),
        listCloudPayments(),
        listCloudQuotations(),
        isStaffRole(user) ? listCloudContactMessages() : Promise.resolve([]),
        isStaffRole(user) ? listCloudWorkflowHistory() : Promise.resolve([]),
      ])
    : [[], [], [], [], []];

  // =========================================================================
  // 1. OFFICIAL PRINTABLE PAYMENT RECEIPT PDF
  // =========================================================================
  if (type === "receipt") {
    const paymentId = Number(req.nextUrl.searchParams.get("paymentId") || 0);
    const cloudPay = cloudPayments.find((p) => p.id === paymentId);
    const linkedReq = cloudPay ? cloudRequests.find((r) => r.id === cloudPay.request_id) : null;

    if (!cloudPay) {
      return NextResponse.json({ error: "Payment receipt not found." }, { status: 404 });
    }

    if (!isStaffRole(user)) {
      const uEmail = user.email.trim().toLowerCase();
      const owns =
        (cloudPay.customer_email || "").trim().toLowerCase() === uEmail ||
        (linkedReq?.email || "").trim().toLowerCase() === uEmail ||
        (linkedReq?.portal_email || "").trim().toLowerCase() === uEmail;
      if (!owns) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    filename = `EcoGreen-Receipt-${cloudPay.receipt_number}.pdf`;
    drawHeader("OFFICIAL PAYMENT RECEIPT", `Receipt No: ${cloudPay.receipt_number}`);

    // Prominent Receipt Box
    page.drawRectangle({ x: 40, y: y - 92, width: width - 80, height: 96, color: light, borderColor: green, borderWidth: 1.5 });
    page.drawText("PAYMENT RECEIVED & CONFIRMED", { x: 56, y: y - 18, size: 9, font: bold, color: green });
    page.drawText(money(Number(cloudPay.amount), cloudPay.currency), { x: 56, y: y - 48, size: 24, font: bold, color: deep });
    page.drawText(`Receipt #: ${safeAscii(cloudPay.receipt_number)}   |   Date: ${safeAscii(cloudPay.payment_date)}`, {
      x: 56,
      y: y - 68,
      size: 9,
      font: bold,
      color: dark,
    });
    page.drawText(`Method: ${safeAscii(cloudPay.payment_method)}${cloudPay.reference_code ? `   |   Ref: ${safeAscii(cloudPay.reference_code)}` : ""}`, {
      x: 56,
      y: y - 82,
      size: 8.5,
      font,
      color: muted,
    });
    y -= 115;

    drawSectionTitle("RECEIVED FROM (CLIENT DETAILS)");
    const clientRows: [string, string][] = [
      ["Client Name", safeAscii(linkedReq?.full_name || cloudPay.customer_email || "Client")],
      ["Organization", safeAscii(linkedReq?.company_name || "Individual / Residential")],
      ["Phone / Email", safeAscii(`${linkedReq?.phone || ""}  |  ${linkedReq?.email || cloudPay.customer_email || ""}`)],
      ["Property Location", safeAscii(linkedReq?.property_location || "Monrovia, Liberia")],
    ];
    for (const [label, val] of clientRows) {
      page.drawText(`${label}:`, { x: 44, y, size: 9, font: bold, color: muted });
      page.drawText(val.slice(0, 68), { x: 165, y, size: 9.5, font, color: dark });
      y -= 18;
    }

    drawSectionTitle("SERVICE & ACCOUNT SUMMARY");
    const quoted = Number(linkedReq?.ceo_price || 0);
    const totalPaid = Number(linkedReq?.amount_paid || cloudPay.amount || 0);
    const balance = Math.max(0, Number((quoted - totalPaid).toFixed(2)));
    const summaryRows: [string, string][] = [
      ["Service Rendered", safeAscii(linkedReq?.service_name || "EcoGreen Environmental Service")],
      ["Request / Quote Ref", safeAscii(`${linkedReq?.reference_number || ""}${linkedReq?.quotation_number ? ` / ${linkedReq.quotation_number}` : ""}`)],
      ["Total Quoted Amount", quoted > 0 ? money(quoted, linkedReq?.ceo_currency || cloudPay.currency) : "N/A"],
      ["This Payment", money(Number(cloudPay.amount), cloudPay.currency)],
      ["Total Paid to Date", money(totalPaid, linkedReq?.ceo_currency || cloudPay.currency)],
      ["Remaining Balance", money(balance, linkedReq?.ceo_currency || cloudPay.currency)],
      ["Payment Status", safeAscii(linkedReq?.payment_status || "Paid")],
      ["Recorded By", safeAscii(cloudPay.recorded_by)],
    ];
    for (const [label, val] of summaryRows) {
      page.drawText(`${label}:`, { x: 44, y, size: 9, font: bold, color: muted });
      page.drawText(val.slice(0, 68), { x: 185, y, size: 9.5, font: label === "Remaining Balance" || label === "This Payment" ? bold : font, color: label === "This Payment" ? green : dark });
      y -= 18;
    }

    y -= 24;
    page.drawRectangle({ x: 40, y: y - 42, width: width - 80, height: 46, color: light, borderColor: line, borderWidth: 1 });
    page.drawText("Thank you for choosing ECO-GREEN Environmental & Waste Solutions Inc.", { x: 54, y: y - 16, size: 9.5, font: bold, color: deep });
    page.drawText("This is an official computer-generated payment receipt. Track your live work status anytime in your Client Portal.", {
      x: 54,
      y: y - 31,
      size: 8,
      font,
      color: muted,
    });

    drawFooterNote();
    const bytes = await doc.save();
    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  }

  // =========================================================================
  // 2. CUSTOM MULTI-SECTION TOGGLEABLE REPORT BUILDER (PDF)
  // =========================================================================
  if (type === "custom" || type === "finance_summary" || type === "crm_pipeline" || type === "operations_lifecycle") {
    const rawSections = req.nextUrl.searchParams.get("sections");
    const customTitle = req.nextUrl.searchParams.get("title") || "";
    const fromDate = req.nextUrl.searchParams.get("from") || "";
    const toDate = req.nextUrl.searchParams.get("to") || "";

    const defaultSections =
      type === "finance_summary"
        ? ["summary", "payments", "quotations"]
        : type === "crm_pipeline"
          ? ["summary", "pipeline", "quotations"]
          : type === "operations_lifecycle"
            ? ["summary", "field", "activity"]
            : ["summary", "pipeline", "payments", "quotations", "field"];

    const activeSections = new Set(
      rawSections
        ? rawSections
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : defaultSections
    );

    const inDateRange = (dateStr: string | null | undefined) => {
      if (!dateStr) return true;
      const d = String(dateStr).slice(0, 10);
      if (fromDate && d < fromDate) return false;
      if (toDate && d > toDate) return false;
      return true;
    };

    const filteredReqs = cloudRequests.filter((r) => inDateRange(r.created_at));
    const filteredPays = cloudPayments.filter((p) => inDateRange(p.payment_date || p.created_at));
    const filteredQuotes = cloudQuotations.filter((q) => inDateRange(q.created_at));
    const filteredMsgs = cloudMessages.filter((m) => inDateRange(m.created_at));
    const filteredHist = cloudHistory.filter((h) => inDateRange(h.created_at));

    const reportHeading =
      customTitle ||
      (type === "finance_summary"
        ? "FINANCIAL & COLLECTIONS REPORT"
        : type === "crm_pipeline"
          ? "OPERATIONS & CRM PIPELINE REPORT"
          : type === "operations_lifecycle"
            ? "FIELD EXECUTION & LIFECYCLE REPORT"
            : "CUSTOM EXECUTIVE REPORT");

    const rangeSubtitle =
      fromDate || toDate ? `Period: ${fromDate || "Start"} to ${toDate || today}` : `All Live Records (${activeSections.size} Sections)`;

    filename = `EcoGreen-Report-${today}.pdf`;
    drawHeader(reportHeading, rangeSubtitle);

    const billed = filteredReqs
      .filter((r) => r.ceo_price !== null)
      .reduce((s, r) => s + Number(r.ceo_price || 0), 0);
    const collected = filteredPays.reduce((s, p) => s + Number(p.amount || 0), 0);
    const balance = Math.max(0, billed - collected);
    const completedCount = filteredReqs.filter((r) => r.workflow_stage === "Completed" || r.status === "Completed").length;

    if (activeSections.has("summary")) {
      drawSectionTitle("EXECUTIVE KPI & FINANCIAL SUMMARY");
      ensureSpace(65);
      page.drawRectangle({ x: 40, y: y - 52, width: width - 80, height: 56, color: light, borderColor: line, borderWidth: 1 });
      page.drawText(
        `Total Billed: ${money(billed)}   |   Total Collected: ${money(collected)}   |   Balance Due: ${money(balance)}`,
        { x: 52, y: y - 20, size: 9.5, font: bold, color: deep }
      );
      page.drawText(
        `Requests: ${filteredReqs.length}   |   Payments: ${filteredPays.length}   |   Quotes Issued: ${filteredQuotes.length}   |   Completed Jobs: ${completedCount}`,
        { x: 52, y: y - 38, size: 8.5, font, color: green }
      );
      y -= 70;
    }

    if (activeSections.has("pipeline")) {
      drawSectionTitle(`OPERATIONS PIPELINE & INQUIRIES (${filteredReqs.length})`);
      if (filteredReqs.length === 0) {
        page.drawText("No requests recorded in this period.", { x: 44, y, size: 8.5, font, color: muted });
        y -= 16;
      } else {
        for (const r of filteredReqs.slice(0, 40)) {
          ensureSpace(32);
          page.drawText(safeAscii(`${r.reference_number} — ${r.full_name}${r.company_name ? ` (${r.company_name})` : ""}`).slice(0, 46), {
            x: 42,
            y,
            size: 8.5,
            font: bold,
            color: dark,
          });
          page.drawText(safeAscii(`${r.service_name} | ${r.property_location}`).slice(0, 38), {
            x: 265,
            y,
            size: 7.5,
            font,
            color: muted,
          });
          page.drawText(safeAscii(r.workflow_stage).slice(0, 22), {
            x: 455,
            y,
            size: 7.5,
            font: bold,
            color: green,
          });
          y -= 15;
        }
      }
    }

    if (activeSections.has("payments")) {
      drawSectionTitle(`PAYMENTS & RECEIPTS LEDGER (${filteredPays.length})`);
      const reqById = new Map(cloudRequests.map((r) => [r.id, r]));
      if (filteredPays.length === 0) {
        page.drawText("No payments recorded in this period.", { x: 44, y, size: 8.5, font, color: muted });
        y -= 16;
      } else {
        for (const p of filteredPays.slice(0, 40)) {
          ensureSpace(28);
          const reqItem = reqById.get(p.request_id);
          page.drawText(safeAscii(`${p.receipt_number} | ${p.payment_date}`), { x: 42, y, size: 8.5, font: bold, color: dark });
          page.drawText(safeAscii(`${reqItem?.full_name || p.customer_email || "Client"} — ${p.payment_method}`).slice(0, 42), {
            x: 205,
            y,
            size: 8,
            font,
            color: muted,
          });
          page.drawText(money(Number(p.amount), p.currency), { x: 475, y, size: 8.5, font: bold, color: green });
          y -= 15;
        }
      }
    }

    if (activeSections.has("quotations")) {
      drawSectionTitle(`ISSUED QUOTATIONS (${filteredQuotes.length})`);
      if (filteredQuotes.length === 0) {
        page.drawText("No branded quotations issued in this period.", { x: 44, y, size: 8.5, font, color: muted });
        y -= 16;
      } else {
        for (const q of filteredQuotes.slice(0, 30)) {
          ensureSpace(28);
          page.drawText(safeAscii(`${q.quotation_number} — ${q.customer_name}`).slice(0, 42), { x: 42, y, size: 8.5, font: bold, color: dark });
          page.drawText(safeAscii(`${q.service_description} (${q.status})`).slice(0, 38), { x: 255, y, size: 8, font, color: muted });
          page.drawText(money(Number(q.total_amount), q.currency), { x: 475, y, size: 8.5, font: bold, color: dark });
          y -= 15;
        }
      }
    }

    if (activeSections.has("field")) {
      const fieldJobs = filteredReqs.filter((r) => r.work_progress > 0 || r.assigned_team || r.workflow_stage === "Completed");
      drawSectionTitle(`FIELD WORK EXECUTION & PROGRESS (${fieldJobs.length})`);
      if (fieldJobs.length === 0) {
        page.drawText("No scheduled or active field jobs in this period.", { x: 44, y, size: 8.5, font, color: muted });
        y -= 16;
      } else {
        for (const r of fieldJobs.slice(0, 35)) {
          ensureSpace(28);
          page.drawText(safeAscii(`${r.reference_number} — ${r.service_name}`).slice(0, 44), { x: 42, y, size: 8.5, font: bold, color: dark });
          page.drawText(safeAscii(`Team: ${r.assigned_team || "Unassigned"} | Date: ${r.scheduled_work_date || "TBD"}`).slice(0, 36), {
            x: 260,
            y,
            size: 7.5,
            font,
            color: muted,
          });
          page.drawText(`${r.work_progress || 0}% (${safeAscii(r.workflow_stage).slice(0, 14)})`, {
            x: 445,
            y,
            size: 8,
            font: bold,
            color: green,
          });
          y -= 15;
        }
      }
    }

    if (activeSections.has("messages")) {
      drawSectionTitle(`WEBSITE CONTACT MESSAGES (${filteredMsgs.length})`);
      if (filteredMsgs.length === 0) {
        page.drawText("No contact messages in this period.", { x: 44, y, size: 8.5, font, color: muted });
        y -= 16;
      } else {
        for (const m of filteredMsgs.slice(0, 25)) {
          ensureSpace(28);
          page.drawText(safeAscii(`${m.full_name} (${m.phone || m.email})`).slice(0, 38), { x: 42, y, size: 8.5, font: bold, color: dark });
          page.drawText(safeAscii(`${m.subject} — ${m.status}`).slice(0, 46), { x: 245, y, size: 8, font, color: muted });
          y -= 15;
        }
      }
    }

    if (activeSections.has("activity")) {
      drawSectionTitle(`RECENT AUDIT & WORKFLOW ACTIVITY (${filteredHist.length})`);
      for (const h of filteredHist.slice(0, 25)) {
        ensureSpace(24);
        page.drawText(safeAscii(`${String(h.created_at).slice(0, 16).replace("T", " ")} | ${h.action}`).slice(0, 58), {
          x: 42,
          y,
          size: 8,
          font: bold,
          color: dark,
        });
        page.drawText(safeAscii(`${h.actor_name} (${h.actor_role})`).slice(0, 30), { x: 380, y, size: 7.5, font, color: muted });
        y -= 14;
      }
    }

    drawFooterNote();
    const bytes = await doc.save();
    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  }

  // =========================================================================
  // 3. CLIENT PAYMENT LEDGER (Neon Postgres + SQLite fallback)
  // =========================================================================
  const customerId = Number(req.nextUrl.searchParams.get("customerId") || 0);
  const custEmail = !isStaffRole(user) ? user.email.trim().toLowerCase() : "";

  const myCloudReqs = useCloud
    ? cloudRequests.filter((r) =>
        !isStaffRole(user)
          ? (r.email || "").trim().toLowerCase() === custEmail || (r.portal_email || "").trim().toLowerCase() === custEmail
          : customerId > 0
            ? r.id === customerId
            : true
      )
    : [];
  const myCloudReqIds = new Set(myCloudReqs.map((r) => r.id));
  const myCloudPays = useCloud ? cloudPayments.filter((p) => myCloudReqIds.has(p.request_id)) : [];

  const billed = myCloudReqs.reduce((s, r) => s + Number(r.ceo_price || 0), 0);
  const paid = myCloudPays.reduce((s, p) => s + Number(p.amount || 0), 0);
  const balance = Math.max(0, billed - paid);

  const primaryClient = myCloudReqs[0];
  const clientLabel = primaryClient?.company_name || primaryClient?.full_name || user.fullName;

  filename = `EcoGreen-Ledger-${safeAscii(clientLabel).replace(/[^a-zA-Z0-9]/g, "_")}-${today}.pdf`;
  drawHeader("CLIENT PAYMENT LEDGER", "Official Statement of Services & Payments");

  page.drawRectangle({ x: 40, y: y - 62, width: width - 80, height: 68, color: light, borderColor: line, borderWidth: 1 });
  page.drawText(safeAscii(clientLabel), { x: 52, y: y - 16, size: 11, font: bold, color: deep });
  page.drawText(safeAscii(`Contact: ${primaryClient?.full_name || user.fullName}  |  ${primaryClient?.phone || ""}  |  ${primaryClient?.email || user.email}`), {
    x: 52,
    y: y - 32,
    size: 8.5,
    font,
    color: muted,
  });
  page.drawText(`Total Billed: ${money(billed)}    |    Total Paid: ${money(paid)}    |    Balance Due: ${money(balance)}`, {
    x: 52,
    y: y - 50,
    size: 9.5,
    font: bold,
    color: green,
  });
  y -= 86;

  drawSectionTitle(`SERVICES & QUOTATIONS (${myCloudReqs.length})`);
  for (const r of myCloudReqs) {
    ensureSpace(30);
    page.drawText(safeAscii(`${r.quotation_number || r.reference_number} — ${r.service_name}`).slice(0, 44), {
      x: 42,
      y,
      size: 8.5,
      font: bold,
      color: dark,
    });
    page.drawText(safeAscii(`${r.workflow_stage} (${r.work_progress || 0}%)`).slice(0, 26), { x: 320, y, size: 8, font, color: muted });
    page.drawText(r.ceo_price !== null ? money(Number(r.ceo_price), r.ceo_currency) : "Pending", { x: 470, y, size: 8.5, font: bold, color: dark });
    y -= 16;
  }

  drawSectionTitle(`CONFIRMED PAYMENT RECEIPTS (${myCloudPays.length})`);
  for (const p of myCloudPays) {
    ensureSpace(30);
    page.drawText(safeAscii(`${p.receipt_number}  |  ${p.payment_date}`), { x: 42, y, size: 8.5, font: bold, color: dark });
    page.drawText(safeAscii(`${p.payment_method}${p.reference_code ? ` (Ref: ${p.reference_code})` : ""}`).slice(0, 40), {
      x: 215,
      y,
      size: 8,
      font,
      color: muted,
    });
    page.drawText(money(Number(p.amount), p.currency), { x: 470, y, size: 8.5, font: bold, color: green });
    y -= 16;
  }

  // Avoid unused db lint warning
  void db;

  drawFooterNote();
  const bytes = await doc.save();
  return new NextResponse(Buffer.from(bytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
