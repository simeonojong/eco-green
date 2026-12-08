import { getDb } from "./db";
import { hasCloudDb, getCloudCommsSettings } from "./neon-workflow";

export interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  templateCode?: string;
  dedupKey?: string;
  attachment?: {
    filename: string;
    contentBase64: string;
  };
}

export async function sendBrandedEmail(payload: EmailPayload): Promise<{
  sent: boolean;
  status: string;
  detail?: string;
}> {
  const db = getDb();
  const cloudSettings = hasCloudDb() ? await getCloudCommsSettings().catch(() => null) : null;

  const emailEnabled = cloudSettings ? cloudSettings.email_enabled : true;
  const apiKey = (cloudSettings?.resend_api_key || "").trim() || process.env.RESEND_API_KEY || "";
  const fromAddress =
    (cloudSettings?.email_from || "").trim() ||
    process.env.EMAIL_FROM ||
    "ECO-GREEN Liberia <onboarding@resend.dev>";

  let status = "Queued (Configure Email API Key in Admin → Communications)";
  let sent = false;
  let errorMessage: string | null = "RESEND_API_KEY not configured; email logged for review.";

  if (!emailEnabled) {
    status = "Paused (Email disabled in Communications Settings)";
    errorMessage = "Email channel is turned off in Communications Settings.";
  } else if (apiKey) {
    try {
      const body: Record<string, unknown> = {
        from: fromAddress,
        to: [payload.to],
        subject: payload.subject,
        html: payload.html,
      };
      if (payload.attachment) {
        body.attachments = [
          {
            filename: payload.attachment.filename,
            content: payload.attachment.contentBase64,
          },
        ];
      }

      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        sent = true;
        status = "Sent";
        errorMessage = null;
      } else {
        const errText = await res.text();
        status = "Failed";
        errorMessage = errText.slice(0, 300);
      }
    } catch (err) {
      status = "Failed";
      errorMessage = err instanceof Error ? err.message : "Email dispatch error";
    }
  }

  try {
    db.prepare(
      `INSERT INTO delivery_logs (channel, recipient, template_code, subject, status, attempts, error_message, dedup_key)
       VALUES ('Email', ?, ?, ?, ?, 1, ?, ?)`
    ).run(
      payload.to,
      payload.templateCode ?? null,
      payload.subject,
      status,
      errorMessage,
      payload.dedupKey ?? null
    );
  } catch {
    // Non-fatal log error
  }

  return { sent, status, detail: errorMessage ?? undefined };
}

export function buildEmailWrapper(title: string, bodyHtml: string): string {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://eco-green-iota.vercel.app").replace(/\/$/, "");
  return `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 620px; margin: 0 auto; border: 1px solid #DDE5DF; background: #ffffff;">
      <div style="background: #103D2B; padding: 22px 28px; color: #ffffff;">
        <table style="width:100%; border-collapse:collapse;">
          <tr>
            <td style="width:46px; vertical-align:middle;">
              <img src="${siteUrl}/images/ecogreen/logo-mark.png" alt="ECOgreen Logo" width="38" height="38" style="display:block; border-radius:6px; background:#ffffff; padding:2px;" />
            </td>
            <td style="vertical-align:middle; padding-left:10px;">
              <div style="font-size: 20px; font-weight: 800; letter-spacing: -0.02em; color:#ffffff;">ECOgreen</div>
              <div style="font-size: 10px; color: #8FD16A; text-transform: uppercase; letter-spacing: 0.08em; margin-top: 2px;">
                ECO-GREEN Environmental &amp; Waste Solutions Inc.
              </div>
            </td>
          </tr>
        </table>
      </div>
      <div style="padding: 28px; color: #202B25; font-size: 14px; line-height: 1.6;">
        <h2 style="margin: 0 0 14px 0; font-size: 18px; color: #103D2B;">${title}</h2>
        ${bodyHtml}
      </div>
      <div style="background: #F5F8F4; padding: 16px 28px; border-top: 1px solid #DDE5DF; font-size: 11px; color: #68756D;">
        Crown Prince Plaza, Congo Town, Tubman Blvd, Monrovia, Liberia &bull; Monday – Friday, 8:00 AM – 5:00 PM
      </div>
    </div>
  `;
}
