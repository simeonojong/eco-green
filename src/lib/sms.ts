import { getDb } from "./db";
import { hasCloudDb, getCloudCommsSettings } from "./neon-workflow";
import { normalizeWhatsAppPhone } from "./whatsapp";

export async function sendSmsMessage(params: {
  toPhone: string | null | undefined;
  message: string;
  templateCode?: string;
  dedupKey?: string;
}): Promise<{ sent: boolean; status: string; detail?: string }> {
  const digits = normalizeWhatsAppPhone(params.toPhone);
  if (!digits) {
    return { sent: false, status: "No Phone Number", detail: "Recipient phone number missing." };
  }
  const e164 = `+${digits}`;

  const cloudSettings = hasCloudDb() ? await getCloudCommsSettings().catch(() => null) : null;
  const enabled = cloudSettings ? cloudSettings.sms_enabled : false;
  const provider = cloudSettings?.sms_provider || "twilio";
  const accountSid = (cloudSettings?.sms_account_sid || "").trim() || process.env.TWILIO_ACCOUNT_SID || "";
  const authToken = (cloudSettings?.sms_auth_token || "").trim() || process.env.TWILIO_AUTH_TOKEN || "";
  const fromNumber = (cloudSettings?.sms_from_number || "").trim() || process.env.TWILIO_FROM_NUMBER || "";
  const webhookUrl = (cloudSettings?.sms_webhook_url || "").trim() || process.env.SMS_WEBHOOK_URL || "";

  let sent = false;
  let status = "Queued (Enable & Configure SMS in Admin → Communications)";
  let errorMessage: string | null = "SMS provider not enabled or configured.";

  if (enabled) {
    try {
      if (provider === "twilio" && accountSid && authToken && fromNumber) {
        const body = new URLSearchParams({ To: e164, From: fromNumber, Body: params.message });
        const basic = Buffer.from(`${accountSid}:${authToken}`).toString("base64");
        const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
          method: "POST",
          headers: {
            Authorization: `Basic ${basic}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: body.toString(),
        });
        if (res.ok) {
          sent = true;
          status = "Sent";
          errorMessage = null;
        } else {
          status = "Failed";
          errorMessage = (await res.text()).slice(0, 300);
        }
      } else if (provider === "webhook" && webhookUrl) {
        const res = await fetch(webhookUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
          },
          body: JSON.stringify({ to: e164, from: fromNumber || "ECOGREEN", message: params.message }),
        });
        if (res.ok) {
          sent = true;
          status = "Sent";
          errorMessage = null;
        } else {
          status = "Failed";
          errorMessage = (await res.text()).slice(0, 300);
        }
      } else {
        status = "Pending Provider Config";
        errorMessage = "Please enter your SMS credentials in Admin → Email, SMS & WhatsApp Settings.";
      }
    } catch (err) {
      status = "Failed";
      errorMessage = err instanceof Error ? err.message : "SMS dispatch error";
    }
  }

  try {
    const db = getDb();
    db.prepare(
      `INSERT INTO delivery_logs (channel, recipient, template_code, subject, status, attempts, error_message, dedup_key)
       VALUES ('SMS', ?, ?, ?, ?, 1, ?, ?)`
    ).run(
      e164,
      params.templateCode ?? "sms_message",
      params.message.slice(0, 120),
      status,
      errorMessage,
      params.dedupKey ?? null
    );
  } catch {
    // Non-fatal
  }

  return { sent, status, detail: errorMessage ?? undefined };
}
