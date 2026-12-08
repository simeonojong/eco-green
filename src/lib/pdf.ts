import fs from "node:fs";
import path from "node:path";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export interface QuotationPdfData {
  quotationNumber: string;
  issuedDate: string;
  validUntil?: string | null;
  currency: string;
  customerName: string;
  customerCompany?: string | null;
  customerEmail?: string | null;
  customerPhone?: string | null;
  customerAddress?: string | null;
  serviceDescription: string;
  items: {
    description: string;
    quantity: number;
    unit: string;
    unitPrice: number;
    lineTotal: number;
  }[];
  subtotal: number;
  discountAmount: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  paymentTerms?: string | null;
  serviceDuration?: string | null;
  termsAndConditions?: string | null;
  approvedBy?: string | null;
  company: {
    legalName: string;
    address: string;
    phonePrimary: string;
    phoneSecondary: string;
    emailGeneral: string;
    operatingHours: string;
  };
}

function fmtMoney(amount: number, currency: string) {
  const prefix = currency === "LRD" ? "LRD " : "$";
  return `${prefix}${Number(amount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export async function generateQuotationPdf(data: QuotationPdfData): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]); // A4
  const { width, height } = page.getSize();

  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

  const deepGreen = rgb(0.063, 0.239, 0.169); // #103D2B
  const primaryGreen = rgb(0.09, 0.42, 0.227); // #176B3A
  const charcoal = rgb(0.125, 0.169, 0.145); // #202B25
  const muted = rgb(0.408, 0.459, 0.427); // #68756D
  const softBg = rgb(0.961, 0.973, 0.957); // #F5F8F4
  const lineColor = rgb(0.86, 0.9, 0.87);

  // Header band with EcoGreen Logo
  page.drawRectangle({ x: 0, y: height - 110, width, height: 110, color: deepGreen });

  let textOffsetX = 45;
  try {
    const logoPath = path.resolve(process.cwd(), "public", "images", "ecogreen", "logo-mark.png");
    if (fs.existsSync(logoPath)) {
      const logoBytes = fs.readFileSync(logoPath);
      const logoImg = await doc.embedPng(logoBytes);
      page.drawRectangle({ x: 40, y: height - 92, width: 56, height: 56, color: rgb(1, 1, 1) });
      page.drawImage(logoImg, { x: 44, y: height - 88, width: 48, height: 48 });
      textOffsetX = 108;
    }
  } catch {
    // Fallback to text-only header if logo unavailable
  }

  page.drawText("ECO-GREEN", { x: textOffsetX, y: height - 50, size: 22, font: fontBold, color: rgb(1, 1, 1) });
  page.drawText(data.company.legalName, { x: textOffsetX, y: height - 68, size: 9, font: fontRegular, color: rgb(0.82, 0.92, 0.85) });
  page.drawText(data.company.address, { x: textOffsetX, y: height - 82, size: 8, font: fontRegular, color: rgb(0.75, 0.86, 0.79) });
  const contactLine = [data.company.phonePrimary, data.company.phoneSecondary, data.company.emailGeneral].filter(Boolean).join("  |  ");
  if (contactLine) {
    page.drawText(contactLine, { x: textOffsetX, y: height - 95, size: 8, font: fontRegular, color: rgb(0.75, 0.86, 0.79) });
  }

  // Right header badge
  page.drawText("OFFICIAL QUOTATION", { x: width - 195, y: height - 48, size: 13, font: fontBold, color: rgb(0.65, 0.9, 0.55) });
  page.drawText(`Quote #: ${data.quotationNumber}`, { x: width - 195, y: height - 66, size: 9.5, font: fontBold, color: rgb(1, 1, 1) });
  page.drawText(`Issued: ${data.issuedDate}`, { x: width - 195, y: height - 80, size: 8.5, font: fontRegular, color: rgb(0.85, 0.93, 0.88) });
  if (data.validUntil) {
    page.drawText(`Valid Until: ${data.validUntil}`, { x: width - 195, y: height - 93, size: 8.5, font: fontRegular, color: rgb(0.85, 0.93, 0.88) });
  }

  // Client Details Box
  let y = height - 140;
  page.drawRectangle({ x: 45, y: y - 78, width: width - 90, height: 84, color: softBg, borderColor: lineColor, borderWidth: 1 });
  page.drawText("PREPARED FOR", { x: 58, y: y - 12, size: 8, font: fontBold, color: primaryGreen });
  page.drawText(data.customerName, { x: 58, y: y - 28, size: 11.5, font: fontBold, color: charcoal });
  if (data.customerCompany) {
    page.drawText(data.customerCompany, { x: 58, y: y - 43, size: 9.5, font: fontRegular, color: charcoal });
  }
  const clientMeta = [data.customerPhone, data.customerEmail].filter(Boolean).join("  |  ");
  if (clientMeta) {
    page.drawText(clientMeta, { x: 58, y: y - 57, size: 8.5, font: fontRegular, color: muted });
  }
  if (data.customerAddress) {
    page.drawText(data.customerAddress.slice(0, 75), { x: 58, y: y - 70, size: 8.5, font: fontRegular, color: muted });
  }

  // Service overview
  y -= 105;
  page.drawText("SERVICE SUMMARY", { x: 45, y, size: 8.5, font: fontBold, color: primaryGreen });
  y -= 16;
  page.drawText(data.serviceDescription.slice(0, 95), { x: 45, y, size: 10, font: fontRegular, color: charcoal });

  // Table header
  y -= 30;
  page.drawRectangle({ x: 45, y: y - 6, width: width - 90, height: 22, color: deepGreen });
  page.drawText("DESCRIPTION", { x: 54, y: y + 1, size: 8.5, font: fontBold, color: rgb(1, 1, 1) });
  page.drawText("QTY", { x: 335, y: y + 1, size: 8.5, font: fontBold, color: rgb(1, 1, 1) });
  page.drawText("UNIT PRICE", { x: 385, y: y + 1, size: 8.5, font: fontBold, color: rgb(1, 1, 1) });
  page.drawText("TOTAL", { x: 472, y: y + 1, size: 8.5, font: fontBold, color: rgb(1, 1, 1) });

  y -= 24;
  for (const item of data.items) {
    if (y < 180) break;
    page.drawText(item.description.slice(0, 52), { x: 54, y, size: 9, font: fontRegular, color: charcoal });
    page.drawText(`${item.quantity} ${item.unit}`, { x: 330, y, size: 8.5, font: fontRegular, color: muted });
    page.drawText(fmtMoney(item.unitPrice, data.currency), { x: 385, y, size: 8.5, font: fontRegular, color: charcoal });
    page.drawText(fmtMoney(item.lineTotal, data.currency), { x: 472, y, size: 9, font: fontBold, color: charcoal });
    page.drawLine({ start: { x: 45, y: y - 8 }, end: { x: width - 45, y: y - 8 }, thickness: 0.5, color: lineColor });
    y -= 22;
  }

  // Totals block
  y -= 12;
  const labelX = 370;
  const valX = 472;
  page.drawText("Subtotal:", { x: labelX, y, size: 9, font: fontRegular, color: muted });
  page.drawText(fmtMoney(data.subtotal, data.currency), { x: valX, y, size: 9, font: fontRegular, color: charcoal });

  if (data.discountAmount > 0) {
    y -= 16;
    page.drawText("Discount:", { x: labelX, y, size: 9, font: fontRegular, color: muted });
    page.drawText(`-${fmtMoney(data.discountAmount, data.currency)}`, { x: valX, y, size: 9, font: fontRegular, color: primaryGreen });
  }

  if (data.taxAmount > 0) {
    y -= 16;
    page.drawText(`Tax (${data.taxRate}%):`, { x: labelX, y, size: 9, font: fontRegular, color: muted });
    page.drawText(fmtMoney(data.taxAmount, data.currency), { x: valX, y, size: 9, font: fontRegular, color: charcoal });
  }

  y -= 24;
  page.drawRectangle({ x: labelX - 10, y: y - 7, width: width - 45 - (labelX - 10), height: 24, color: softBg, borderColor: primaryGreen, borderWidth: 1 });
  page.drawText(`TOTAL (${data.currency}):`, { x: labelX, y: y + 1, size: 10, font: fontBold, color: deepGreen });
  page.drawText(fmtMoney(data.totalAmount, data.currency), { x: valX, y: y + 1, size: 10, font: fontBold, color: deepGreen });

  // Terms & Approval
  y -= 42;
  if (data.paymentTerms) {
    page.drawText("Payment Terms:", { x: 45, y, size: 8.5, font: fontBold, color: charcoal });
    page.drawText(data.paymentTerms, { x: 135, y, size: 8.5, font: fontRegular, color: muted });
    y -= 15;
  }
  if (data.serviceDuration) {
    page.drawText("Service Duration:", { x: 45, y, size: 8.5, font: fontBold, color: charcoal });
    page.drawText(data.serviceDuration, { x: 135, y, size: 8.5, font: fontRegular, color: muted });
    y -= 15;
  }
  if (data.termsAndConditions) {
    y -= 6;
    page.drawText("Terms & Conditions:", { x: 45, y, size: 8.5, font: fontBold, color: charcoal });
    y -= 13;
    page.drawText(data.termsAndConditions.slice(0, 110), { x: 45, y, size: 8, font: fontRegular, color: muted });
  }

  // Footer
  page.drawLine({ start: { x: 45, y: 65 }, end: { x: width - 45, y: 65 }, thickness: 0.7, color: lineColor });
  page.drawText(
    `Authorized By: ${data.approvedBy || "Management, ECO-GREEN Environmental & Waste Solutions Inc."}`,
    { x: 45, y: 48, size: 8.5, font: fontBold, color: charcoal }
  );
  page.drawText(
    `Operating Hours: ${data.company.operatingHours}  •  Cleaner Spaces. Healthier Communities.`,
    { x: 45, y: 34, size: 8, font: fontRegular, color: muted }
  );

  return doc.save();
}
