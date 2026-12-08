import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser, hasPermission, logAudit } from "@/lib/auth";
import { dispatchNotification, checkRateLimit } from "@/lib/notifications";
import { sendBrandedEmail, buildEmailWrapper } from "@/lib/email";
import { getCompanySettings } from "@/lib/data";
import {
  hasCloudDb,
  createCloudContactMessage,
  listCloudContactMessages,
  updateCloudContactMessageStatus,
} from "@/lib/neon-workflow";

const contactSchema = z.object({
  inquiryType: z.enum(["General", "Corporate"]).default("General"),
  fullName: z.string().trim().min(2, "Please enter your full name.").max(120),
  companyName: z.string().trim().max(150).optional().default(""),
  email: z.string().trim().email("Please enter a valid email address.").optional().or(z.literal("")),
  phone: z.string().trim().min(6, "Please enter a valid phone number.").max(40),
  subject: z.string().trim().min(3, "Please enter a subject.").max(200),
  message: z.string().trim().min(10, "Please enter a brief message (at least 10 characters).").max(4000),
  websiteHoneypot: z.string().optional().default(""),
});

export async function GET() {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "messages.manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (hasCloudDb()) {
    const messages = await listCloudContactMessages();
    return NextResponse.json({ messages });
  }
  const db = getDb();
  const messages = db.prepare("SELECT * FROM contact_messages ORDER BY created_at DESC").all();
  return NextResponse.json({ messages });
}

export async function POST(req: NextRequest) {
  try {
    ensureSeeded();
    const ip = req.headers.get("x-forwarded-for") || "local";
    if (!checkRateLimit(`contact:${ip}`, 10, 60_000)) {
      return NextResponse.json({ error: "Too many messages. Please try again shortly." }, { status: 429 });
    }

    const body = await req.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        { error: firstIssue?.message || "Please fill in all required fields accurately." },
        { status: 400 }
      );
    }

    if (parsed.data.websiteHoneypot) {
      return NextResponse.json({ ok: true }, { status: 201 });
    }

    const db = getDb();
    const d = parsed.data;
    const res = db
      .prepare(
        `INSERT INTO contact_messages (inquiry_type, full_name, company_name, email, phone, subject, message)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(d.inquiryType, d.fullName, d.companyName || null, d.email || null, d.phone, d.subject, d.message);

    const msgId = Number(res.lastInsertRowid);
    if (hasCloudDb()) {
      await createCloudContactMessage({
        fullName: d.fullName,
        email: d.email || "no-email@ecogreenliberia.com",
        phone: d.phone,
        subject: `[${d.inquiryType}] ${d.subject}`,
        message: d.message,
      });
    }

    dispatchNotification({
      title: `New ${d.inquiryType} Contact Message`,
      message: `${d.fullName}: ${d.subject}`,
      link: "/admin?tab=messages",
      dedupKey: `contact-${msgId}`,
    });

    const settings = getCompanySettings();
    const companyEmail = settings.email_general || settings.email_quotations || "ecogreenlr@gmail.com";
    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://eco-green-iota.vercel.app").replace(/\/$/, "");
    const officePhone = [settings.phone_primary, settings.phone_secondary].filter(Boolean).join(" / ") || "+231 888 603603 / +231 776 603603";
    const inquiryLabel = d.inquiryType === "Corporate" ? "Corporate Service Inquiry" : "General Inquiry";

    // 1. Automatically email the Ecogreen company inbox
    await sendBrandedEmail({
      to: companyEmail,
      subject: `New ${inquiryLabel} from ${d.fullName} — ${d.subject}`,
      templateCode: "team_contact_message",
      dedupKey: `team-contact-${msgId}-${Date.now()}`,
      html: buildEmailWrapper(
        `New ${inquiryLabel} Received`,
        `
          <p>A visitor has sent a new <strong>${inquiryLabel.toLowerCase()}</strong> through the EcoGreen website and it has been logged in the Admin Dashboard:</p>
          <table style="width:100%; border-collapse:collapse; margin:14px 0; font-size:13px;">
            <tr><td style="padding:6px 0; color:#68756D; width:34%;">Inquiry Type:</td><td style="padding:6px 0; font-weight:700; color:#176B3A;">${inquiryLabel}</td></tr>
            <tr><td style="padding:6px 0; color:#68756D;">Full Name:</td><td style="padding:6px 0; font-weight:600;">${d.fullName}${d.companyName ? ` (${d.companyName})` : ""}</td></tr>
            <tr><td style="padding:6px 0; color:#68756D;">Phone:</td><td style="padding:6px 0;">${d.phone}</td></tr>
            <tr><td style="padding:6px 0; color:#68756D;">Email:</td><td style="padding:6px 0;">${d.email || "Not provided"}</td></tr>
            <tr><td style="padding:6px 0; color:#68756D;">Subject:</td><td style="padding:6px 0; font-weight:600;">${d.subject}</td></tr>
          </table>
          <div style="background:#F5F8F4; border-left:3px solid #176B3A; padding:12px; margin:12px 0;">
            <strong>Message:</strong><br/>
            ${d.message.replace(/\n/g, "<br/>")}
          </div>
          <p style="margin-top:18px;">
            <a href="${siteUrl}/admin" style="background:#176B3A; color:#ffffff; padding:11px 20px; text-decoration:none; font-weight:600; display:inline-block;">
              View &amp; Respond in Admin Dashboard
            </a>
          </p>
        `
      ),
    });

    // 2. Automatically send a warm, professional confirmation letter to the sender
    if (d.email) {
      await sendBrandedEmail({
        to: d.email,
        subject: `Thank You, ${d.fullName} — We Received Your ${inquiryLabel}`,
        templateCode: "contact_confirmation",
        dedupKey: `cust-contact-${msgId}-${Date.now()}`,
        html: buildEmailWrapper(
          `We Have Received Your Message`,
          `
            <p>Dear ${d.fullName}${d.companyName ? ` (${d.companyName})` : ""},</p>
            <p>Warm greetings from <strong>ECO-GREEN Environmental &amp; Waste Solutions Inc.</strong></p>
            <p>Thank you for writing to us. This letter is to confirm that your <strong>${inquiryLabel.toLowerCase()}</strong> has been successfully received by our team in Monrovia.</p>

            <div style="background:#F5F8F4; border:1px solid #DDE5DF; padding:16px; margin:18px 0;">
              <p style="margin:0 0 10px 0; font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:0.06em; color:#103D2B;">
                Your Inquiry Details
              </p>
              <table style="width:100%; border-collapse:collapse; font-size:13px;">
                <tr><td style="padding:5px 0; color:#68756D; width:34%;">Inquiry Type:</td><td style="padding:5px 0; font-weight:600;">${inquiryLabel}</td></tr>
                <tr><td style="padding:5px 0; color:#68756D;">Subject:</td><td style="padding:5px 0; font-weight:700; color:#176B3A;">${d.subject}</td></tr>
                <tr><td style="padding:5px 0; color:#68756D;">Phone Provided:</td><td style="padding:5px 0;">${d.phone}</td></tr>
              </table>
              <p style="margin:10px 0 0 0; padding-top:10px; border-top:1px solid #DDE5DF; font-size:12px; color:#202B25;">
                <strong>Your Message:</strong><br/>
                ${d.message.replace(/\n/g, "<br/>")}
              </p>
            </div>

            <p>A member of our customer service team is reviewing your message and will respond to you promptly during our office hours (Monday – Friday, 8:00 AM – 5:00 PM). For urgent operational assistance, you may also reach us directly at <strong>${officePhone}</strong>.</p>

            <p style="margin-top:20px;">
              Warm regards,<br/>
              <strong>Customer Service Team</strong><br/>
              ECO-GREEN Environmental &amp; Waste Solutions Inc.<br/>
              <span style="font-size:12px; color:#68756D;">Crown Prince Plaza, Congo Town, Tubman Blvd, Monrovia, Liberia &bull; ${companyEmail}</span>
            </p>
          `
        ),
      });
    }

    logAudit({ action: "CREATE_CONTACT_MESSAGE", entityType: "contact_message", entityId: msgId, ipAddress: ip });
    return NextResponse.json({ id: msgId, ok: true }, { status: 201 });
  } catch (err) {
    console.error("Contact error:", err);
    return NextResponse.json({ error: "Failed to submit message." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "messages.manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const { id, status } = await req.json();
  if (hasCloudDb()) {
    await updateCloudContactMessageStatus(Number(id), String(status), user.fullName);
  }
  const db = getDb();
  db.prepare("UPDATE contact_messages SET status = ? WHERE id = ?").run(status, Number(id));
  logAudit({ user, action: "UPDATE_CONTACT_MESSAGE", entityType: "contact_message", entityId: id, details: { status } });
  return NextResponse.json({ ok: true });
}
