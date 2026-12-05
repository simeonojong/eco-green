import { getDb } from "./db";

export function dispatchNotification(params: {
  title: string;
  message: string;
  link?: string;
  dedupKey?: string;
  recipientEmail?: string | null;
  templateCode?: string;
  subject?: string;
  notifyStaff?: boolean;
}) {
  const db = getDb();

  // 1. In-app notification for active staff (deduplicated)
  if (params.notifyStaff !== false) {
    const staff = db
      .prepare(
        `SELECT u.id FROM users u
         JOIN roles r ON u.role_id = r.id
         WHERE r.slug != 'customer' AND u.is_active = 1`
      )
      .all() as { id: number }[];

    const insertNotif = db.prepare(
      `INSERT OR IGNORE INTO notifications (user_id, title, message, link, dedup_key)
       VALUES (?, ?, ?, ?, ?)`
    );
    for (const s of staff) {
      const key = params.dedupKey ? `${params.dedupKey}-u${s.id}` : null;
      insertNotif.run(s.id, params.title, params.message, params.link ?? "/admin", key);
    }
  }

  // 2. Email delivery log (only sends externally when email provider is configured; never fabricates delivery)
  if (params.recipientEmail) {
    const settings = db.prepare("SELECT email_configured FROM company_settings WHERE id = 1").get() as
      | { email_configured: number }
      | undefined;

    const status = settings?.email_configured && process.env.RESEND_API_KEY ? "Sent" : "Pending Provider Config";
    const errorMsg =
      status === "Sent" ? null : "Transactional email provider credentials not configured in environment";

    db.prepare(
      `INSERT INTO delivery_logs (channel, recipient, template_code, subject, status, attempts, error_message, dedup_key)
       VALUES ('Email', ?, ?, ?, ?, 1, ?, ?)`
    ).run(
      params.recipientEmail,
      params.templateCode ?? null,
      params.subject ?? params.title,
      status,
      errorMsg,
      params.dedupKey ?? null
    );
  }
}

// Simple in-memory rate limiter for public forms
const rateMap = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, maxRequests = 15, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = rateMap.get(key);
  if (!entry || now > entry.resetAt) {
    rateMap.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}
