import { NextRequest, NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser, hasPermission, logAudit } from "@/lib/auth";
import {
  hasCloudDb,
  getCloudCommsSettings,
  saveCloudCommsSettings,
  listCloudNewsletterSubscribers,
  upsertCloudNewsletterSubscriber,
  deleteCloudNewsletterSubscriber,
  listCloudNewsletterCampaigns,
  recordCloudNewsletterCampaign,
  listCloudServiceRequests,
} from "@/lib/neon-workflow";
import { sendBrandedEmail, buildEmailWrapper } from "@/lib/email";
import { sendWhatsAppMessage } from "@/lib/whatsapp";
import { sendSmsMessage } from "@/lib/sms";

export async function GET() {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user || (!hasPermission(user, "settings.manage") && !hasPermission(user, "dashboard.view"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [settings, subscribers, campaigns] = hasCloudDb()
    ? await Promise.all([
        getCloudCommsSettings(),
        listCloudNewsletterSubscribers(),
        listCloudNewsletterCampaigns(),
      ])
    : [null, [], []];

  return NextResponse.json({
    cloudConnected: hasCloudDb(),
    settings: settings || {
      email_enabled: true,
      email_provider: "resend",
      resend_api_key: "",
      email_from: "ECO-GREEN Liberia <onboarding@resend.dev>",
      company_notification_email: "ecogreenlr@gmail.com",
      sms_enabled: false,
      sms_provider: "twilio",
      sms_account_sid: "",
      sms_auth_token: "",
      sms_from_number: "",
      sms_webhook_url: "",
      whatsapp_enabled: true,
      whatsapp_business_number: "+231 888 603603",
      whatsapp_phone_number_id: "",
      whatsapp_api_token: "",
      whatsapp_auto_send: false,
      newsletter_auto_subscribe_clients: true,
      newsletter_auto_welcome_enabled: true,
      newsletter_welcome_subject: "Welcome to the EcoGreen Liberia Sustainability Newsletter",
      newsletter_welcome_body:
        "Thank you for connecting with ECO-GREEN Environmental & Waste Solutions Inc. You will receive environmental compliance tips, waste collection schedules, and EcoGreen Monrovia updates.",
      newsletter_cadence: "Monthly",
    },
    subscribers,
    campaigns,
  });
}

export async function PATCH(req: NextRequest) {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user || (!hasPermission(user, "settings.manage") && user.roleSlug !== "super_admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!hasCloudDb()) {
    return NextResponse.json({ error: "Cloud database not configured." }, { status: 503 });
  }
  const body = await req.json();
  const updated = await saveCloudCommsSettings(body);
  logAudit({ user, action: "UPDATE_COMMS_SETTINGS", entityType: "comms_settings", entityId: 1 });
  return NextResponse.json({ ok: true, settings: updated });
}

export async function POST(req: NextRequest) {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "dashboard.view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://eco-green-iota.vercel.app").replace(/\/$/, "");

  if (body.action === "test_email") {
    const to = String(body.to || user.email).trim();
    const res = await sendBrandedEmail({
      to,
      subject: "EcoGreen System Test Email",
      templateCode: "test_email",
      html: buildEmailWrapper(
        "Email Delivery Test Successful",
        `<p>Hello ${user.fullName},</p><p>This is a live test email from your <strong>EcoGreen Administration System</strong>. Your Email configuration is active and ready to send quotations, receipts, and newsletters.</p>`
      ),
    });
    return NextResponse.json({ ok: res.sent, result: res });
  }

  if (body.action === "test_sms") {
    const res = await sendSmsMessage({
      toPhone: String(body.to || ""),
      message: "EcoGreen Liberia SMS Test: Your SMS gateway is active and connected!",
      templateCode: "test_sms",
    });
    return NextResponse.json({ ok: res.sent, result: res });
  }

  if (body.action === "test_whatsapp") {
    const res = await sendWhatsAppMessage({
      toPhone: String(body.to || ""),
      message: "EcoGreen Liberia WhatsApp Test: Your WhatsApp Business channel is ready!",
      templateCode: "test_whatsapp",
    });
    return NextResponse.json({ ok: true, result: res });
  }

  if (body.action === "add_subscriber") {
    const email = String(body.email || "").trim();
    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }
    const sub = await upsertCloudNewsletterSubscriber({
      email,
      fullName: body.fullName || null,
      source: "Admin Manual Add",
    });
    return NextResponse.json({ ok: true, subscriber: sub?.subscriber });
  }

  if (body.action === "delete_subscriber") {
    await deleteCloudNewsletterSubscriber(Number(body.id));
    return NextResponse.json({ ok: true });
  }

  if (body.action === "sync_clients_to_newsletter") {
    const requests = await listCloudServiceRequests();
    let added = 0;
    for (const r of requests) {
      if (r.email && r.email.includes("@")) {
        const res = await upsertCloudNewsletterSubscriber({
          email: r.email,
          fullName: r.full_name,
          source: "Client Auto-Sync",
        });
        if (res?.isNew) added += 1;
      }
    }
    return NextResponse.json({ ok: true, added });
  }

  if (body.action === "send_newsletter") {
    const subject = String(body.subject || "").trim();
    const messageBody = String(body.body || "").trim();
    if (!subject || !messageBody) {
      return NextResponse.json({ error: "Please provide both a subject and newsletter message." }, { status: 400 });
    }
    const subscribers = (await listCloudNewsletterSubscribers()).filter((s) => s.is_subscribed);
    if (subscribers.length === 0) {
      return NextResponse.json({ error: "No active newsletter subscribers yet. Click Sync Existing Clients first." }, { status: 400 });
    }

    let sentCount = 0;
    for (const sub of subscribers) {
      const unsubUrl = `${siteUrl}/api/newsletter?unsubscribe=${encodeURIComponent(sub.email)}`;
      const res = await sendBrandedEmail({
        to: sub.email,
        subject,
        templateCode: "newsletter_campaign",
        dedupKey: `nl-${Date.now()}-${sub.id}`,
        html: buildEmailWrapper(
          subject,
          `
            <p>Dear ${sub.full_name || "Valued EcoGreen Client"},</p>
            <div style="white-space:pre-line; line-height:1.7;">${messageBody.replace(/\n/g, "<br/>")}</div>
            <p style="margin-top:20px;">
              <a href="${siteUrl}/quote" style="background:#176B3A; color:#ffffff; padding:10px 18px; text-decoration:none; font-weight:600; display:inline-block;">
                Request a Service or Visit EcoGreen
              </a>
            </p>
            <p style="margin-top:20px; font-size:11px; color:#68756D;">
              You are receiving this newsletter as a valued client or subscriber of ECO-GREEN Liberia.
              <a href="${unsubUrl}" style="color:#68756D;">Unsubscribe</a>
            </p>
          `
        ),
      });
      if (res.sent) sentCount += 1;
    }

    const status = sentCount > 0 ? `Sent (${sentCount}/${subscribers.length})` : `Queued (${subscribers.length} subscribers)`;
    await recordCloudNewsletterCampaign({
      subject,
      body: messageBody,
      recipientsCount: subscribers.length,
      sentBy: user.fullName,
      status,
    });

    logAudit({ user, action: "SEND_NEWSLETTER_CAMPAIGN", entityType: "newsletter", details: { subject, recipients: subscribers.length, sentCount } });
    return NextResponse.json({ ok: true, recipients: subscribers.length, sentCount, status });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
