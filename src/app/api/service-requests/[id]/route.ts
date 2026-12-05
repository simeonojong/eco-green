import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser, hasPermission, logAudit } from "@/lib/auth";

const VALID_STATUSES = [
  "New Inquiry",
  "Contacted",
  "Assessment Scheduled",
  "Assessment Completed",
  "Quotation Prepared",
  "Quotation Sent",
  "Negotiation",
  "Accepted",
  "Rejected",
  "Service Scheduled",
  "Completed",
  "Cancelled",
] as const;

const patchSchema = z.object({
  status: z.enum(VALID_STATUSES).optional(),
  assignedTo: z.number().nullable().optional(),
  internalNotes: z.string().max(4000).optional(),
  followUpDate: z.string().nullable().optional(),
  communicationNote: z
    .object({
      channel: z.string().default("Phone"),
      summary: z.string().min(2).max(2000),
    })
    .optional(),
  convertToCustomer: z.boolean().optional(),
});

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "inquiries.manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const reqId = Number(id);
  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  }

  const db = getDb();
  const existing = db.prepare("SELECT * FROM service_requests WHERE id = ?").get(reqId) as
    | Record<string, unknown>
    | undefined;
  if (!existing) return NextResponse.json({ error: "Inquiry not found" }, { status: 404 });

  const d = parsed.data;
  db.prepare(
    `UPDATE service_requests
     SET status = COALESCE(?, status),
         assigned_to = CASE WHEN ? = 1 THEN ? ELSE assigned_to END,
         internal_notes = COALESCE(?, internal_notes),
         follow_up_date = CASE WHEN ? = 1 THEN ? ELSE follow_up_date END,
         updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    d.status ?? null,
    d.assignedTo !== undefined ? 1 : 0,
    d.assignedTo ?? null,
    d.internalNotes ?? null,
    d.followUpDate !== undefined ? 1 : 0,
    d.followUpDate ?? null,
    reqId
  );

  if (d.communicationNote) {
    db.prepare(
      "INSERT INTO inquiry_communications (service_request_id, user_id, channel, summary) VALUES (?, ?, ?, ?)"
    ).run(reqId, user.id, d.communicationNote.channel, d.communicationNote.summary);
  }

  if (d.convertToCustomer && !existing.customer_id) {
    const custRes = db
      .prepare(
        `INSERT INTO customers (full_name, company_name, customer_type, email, phone, whatsapp, address)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        String(existing.full_name),
        existing.company_name ? String(existing.company_name) : null,
        String(existing.customer_type),
        existing.email ? String(existing.email) : null,
        String(existing.phone),
        existing.whatsapp ? String(existing.whatsapp) : null,
        String(existing.property_location)
      );
    const newCustId = Number(custRes.lastInsertRowid);
    db.prepare("UPDATE service_requests SET customer_id = ? WHERE id = ?").run(newCustId, reqId);
    db.prepare(
      "INSERT INTO customer_properties (customer_id, property_name, property_type, location, estimated_size) VALUES (?, ?, ?, ?, ?)"
    ).run(
      newCustId,
      existing.company_name ? String(existing.company_name) : `${existing.full_name} Property`,
      String(existing.property_type),
      String(existing.property_location),
      existing.estimated_size ? String(existing.estimated_size) : null
    );
  }

  logAudit({
    user,
    action: "UPDATE_SERVICE_REQUEST",
    entityType: "service_request",
    entityId: reqId,
    details: d as Record<string, unknown>,
  });

  const updated = db.prepare("SELECT * FROM service_requests WHERE id = ?").get(reqId);
  return NextResponse.json({ request: updated });
}
