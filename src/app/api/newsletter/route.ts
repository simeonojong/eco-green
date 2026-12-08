import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  hasCloudDb,
  upsertCloudNewsletterSubscriber,
  unsubscribeCloudNewsletterByEmail,
  getCloudCommsSettings,
} from "@/lib/neon-workflow";
import { sendBrandedEmail, buildEmailWrapper } from "@/lib/email";

const subSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  fullName: z.string().trim().max(120).optional().default(""),
});

export async function GET(req: NextRequest) {
  const email = req.nextUrl.searchParams.get("unsubscribe");
  if (email && hasCloudDb()) {
    await unsubscribeCloudNewsletterByEmail(email);
    return new NextResponse(
      `<html><body style="font-family:Inter,sans-serif;max-width:520px;margin:60px auto;padding:24px;border:1px solid #DDE5DF;">
        <h2 style="color:#103D2B;">Unsubscribed from EcoGreen Newsletter</h2>
        <p style="color:#526058;font-size:14px;"><strong>${email}</strong> has been removed from future EcoGreen newsletter broadcasts.</p>
      </body></html>`,
      { headers: { "Content-Type": "text/html" } }
    );
  }
  return NextResponse.json({ ok: true });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = subSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid email." }, { status: 400 });
    }

    if (hasCloudDb()) {
      const res = await upsertCloudNewsletterSubscriber({
        email: parsed.data.email,
        fullName: parsed.data.fullName || null,
        source: "Website Footer",
      });
      const settings = await getCloudCommsSettings();
      if (res?.isNew && settings?.newsletter_auto_welcome_enabled !== false) {
        const subject =
          settings?.newsletter_welcome_subject || "Welcome to the EcoGreen Liberia Sustainability Newsletter";
        const welcomeBody =
          settings?.newsletter_welcome_body ||
          "Thank you for subscribing to ECO-GREEN Environmental & Waste Solutions Inc. You will receive helpful environmental compliance tips, waste collection schedules, and EcoGreen Monrovia updates.";
        await sendBrandedEmail({
          to: parsed.data.email,
          subject,
          templateCode: "newsletter_welcome",
          html: buildEmailWrapper(
            subject,
            `<p>Dear ${parsed.data.fullName || "Friend"},</p><p>${welcomeBody.replace(/\n/g, "<br/>")}</p><p>Warm regards,<br/><strong>The EcoGreen Liberia Team</strong></p>`
          ),
        });
      }
    }

    return NextResponse.json({ ok: true, message: "Subscribed! Welcome to the EcoGreen Newsletter." }, { status: 201 });
  } catch (err) {
    console.error("Newsletter subscribe error:", err);
    return NextResponse.json({ error: "Could not subscribe right now." }, { status: 500 });
  }
}
