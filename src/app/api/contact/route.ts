import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser, hasPermission, logAudit } from "@/lib/auth";
import { dispatchNotification, checkRateLimit } from "@/lib/notifications";
import {
  hasCloudDb,
  createCloudContactMessage,
  listCloudContactMessages,
  updateCloudContactMessageStatus,
} from "@/lib/neon-workflow";

const contactSchema = z.object({
  inquiryType: z.enum(["General", "Corporate"]).default("General"),
  fullName: z.string().min(2).max(120),
  companyName: z.string().max(150).optional().default(""),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().min(6).max(40),
  subject: z.string().min(3).max(200),
  message: z.string().min(10).max(4000),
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
      return NextResponse.json({ error: "Please fill in all required fields accurately." }, { status: 400 });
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
      recipientEmail: d.email || null,
      subject: `Ecogreen — We Received Your Message`,
    });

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
