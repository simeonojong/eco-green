import { getDb } from "./db";

export function normalizeWhatsAppPhone(raw: string | null | undefined): string {
  if (!raw) return "";
  let digits = raw.replace(/[^\d]/g, "");
  if (!digits) return "";
  // Normalize Liberian local mobile numbers (e.g. 0888603603 or 0776603603 -> 231888603603)
  if (digits.startsWith("0") && (digits.length === 9 || digits.length === 10)) {
    digits = `231${digits.slice(1)}`;
  }
  return digits;
}

export function buildWhatsAppDirectLink(phone: string | null | undefined, message: string): string | null {
  const digits = normalizeWhatsAppPhone(phone);
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export async function sendWhatsAppMessage(params: {
  toPhone: string | null | undefined;
  message: string;
  templateCode?: string;
  dedupKey?: string;
}): Promise<{
  sent: boolean;
  status: string;
  directUrl: string | null;
  detail?: string;
}> {
  const digits = normalizeWhatsAppPhone(params.toPhone);
  const directUrl = digits ? buildWhatsAppDirectLink(digits, params.message) : null;

  if (!digits) {
    return {
      sent: false,
      status: "No Phone Number",
      directUrl: null,
      detail: "Client did not provide a valid WhatsApp or phone number.",
    };
  }

  const token = process.env.WHATSAPP_API_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  let sent = false;
  let status = "Ready via Direct WhatsApp Link (Configure WHATSAPP_API_TOKEN for auto-send)";
  let errorMessage: string | null = "WHATSAPP_API_TOKEN not configured; direct wa.me link generated.";

  if (token && phoneNumberId) {
    try {
      const res = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: digits,
          type: "text",
          text: {
            preview_url: true,
            body: params.message,
          },
        }),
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
      errorMessage = err instanceof Error ? err.message : "WhatsApp API dispatch error";
    }
  }

  try {
    const db = getDb();
    db.prepare(
      `INSERT INTO delivery_logs (channel, recipient, template_code, subject, status, attempts, error_message, dedup_key)
       VALUES ('WhatsApp', ?, ?, ?, ?, 1, ?, ?)`
    ).run(
      digits,
      params.templateCode ?? "whatsapp_message",
      params.message.slice(0, 120),
      status,
      errorMessage,
      params.dedupKey ?? null
    );
  } catch {
    // Non-fatal logging error
  }

  return { sent, status, directUrl, detail: errorMessage ?? undefined };
}
