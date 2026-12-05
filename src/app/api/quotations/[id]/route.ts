import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser, hasPermission, logAudit } from "@/lib/auth";
import { dispatchNotification } from "@/lib/notifications";

const patchSchema = z.object({
  status: z.enum(["Draft", "Sent", "Accepted", "Rejected"]).optional(),
  changeNote: z.string().max(300).optional(),
});

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const quotationId = Number(id);
  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });

  const db = getDb();
  const quote = db.prepare("SELECT * FROM quotations WHERE id = ?").get(quotationId) as
    | Record<string, unknown>
    | undefined;
  if (!quote) return NextResponse.json({ error: "Quotation not found" }, { status: 404 });

  // Customers may only Accept or Reject their own Sent quotations
  if (user.roleSlug === "customer") {
    const cust = db.prepare("SELECT id FROM customers WHERE user_id = ?").get(user.id) as { id: number } | undefined;
    const ownsQuote =
      quote.customer_id === cust?.id ||
      String(quote.customer_email || "").toLowerCase() === user.email.toLowerCase();
    if (!ownsQuote || !["Accepted", "Rejected"].includes(parsed.data.status || "")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  } else if (!hasPermission(user, "quotations.manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const nextStatus = parsed.data.status || String(quote.status);
  const nextRev = Number(quote.revision_number || 1) + 1;

  db.prepare(
    "UPDATE quotations SET status = ?, revision_number = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(nextStatus, nextRev, quotationId);

  db.prepare(
    "INSERT INTO quotation_revisions (quotation_id, revision_number, snapshot_json, change_note, created_by) VALUES (?, ?, ?, ?, ?)"
  ).run(
    quotationId,
    nextRev,
    JSON.stringify({ ...quote, status: nextStatus }),
    parsed.data.changeNote || `Status updated to ${nextStatus}`,
    user.id
  );

  if (quote.service_request_id) {
    const srStatusMap: Record<string, string> = {
      Sent: "Quotation Sent",
      Accepted: "Accepted",
      Rejected: "Rejected",
    };
    if (srStatusMap[nextStatus]) {
      db.prepare("UPDATE service_requests SET status = ?, updated_at = datetime('now') WHERE id = ?").run(
        srStatusMap[nextStatus],
        Number(quote.service_request_id)
      );
    }
  }

  dispatchNotification({
    title: `Quotation ${quote.quotation_number} — ${nextStatus}`,
    message: `Quotation ${quote.quotation_number} for ${quote.customer_name} was marked as ${nextStatus}.`,
    link: "/admin?tab=quotations",
    dedupKey: `qt-${quote.quotation_number}-${nextStatus}-${nextRev}`,
  });

  logAudit({
    user,
    action: "UPDATE_QUOTATION_STATUS",
    entityType: "quotation",
    entityId: quotationId,
    details: { status: nextStatus },
  });

  return NextResponse.json({ ok: true, status: nextStatus });
}
