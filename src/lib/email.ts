import { getDb } from "./db";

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
  const apiKey = process.env.RESEND_API_KEY;
  const fromAddress =
    process.env.EMAIL_FROM || "ECO-GREEN Liberia <onboarding@resend.dev>";

  let status = "Queued (Configure RESEND_API_KEY in .env.local)";
  let sent = false;
  let errorMessage: string | null = "RESEND_API_KEY not configured; email logged for review.";

  if (apiKey) {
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

  return { sent, status, detail: errorMessage ?? undefined };
}

export function buildEmailWrapper(title: string, bodyHtml: string): string {
  return `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 620px; margin: 0 auto; border: 1px solid #DDE5DF; background: #ffffff;">
      <div style="background: #103D2B; padding: 24px 28px; color: #ffffff;">
        <div style="font-size: 20px; font-weight: 800; letter-spacing: -0.02em;">ECOgreen</div>
        <div style="font-size: 11px; color: #8FD16A; text-transform: uppercase; letter-spacing: 0.08em; margin-top: 2px;">
          ECO-GREEN Environmental &amp; Waste Solutions Inc.
        </div>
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
