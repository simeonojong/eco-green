import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser, logAudit } from "@/lib/auth";

export async function GET() {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getDb();
  let customer = db.prepare("SELECT * FROM customers WHERE user_id = ?").get(user.id) as
    | Record<string, unknown>
    | undefined;

  if (!customer) {
    const res = db
      .prepare("INSERT INTO customers (user_id, full_name, customer_type, email, phone) VALUES (?, ?, 'Corporate', ?, '')")
      .run(user.id, user.fullName, user.email);
    customer = db.prepare("SELECT * FROM customers WHERE id = ?").get(Number(res.lastInsertRowid)) as Record<string, unknown>;
  }

  const custId = Number(customer.id);
  const properties = db.prepare("SELECT * FROM customer_properties WHERE customer_id = ? ORDER BY created_at DESC").all(custId);
  const requests = db
    .prepare("SELECT * FROM service_requests WHERE customer_id = ? OR LOWER(email) = LOWER(?) ORDER BY created_at DESC")
    .all(custId, user.email);
  const rawQuotations = db
    .prepare(
      "SELECT * FROM quotations WHERE (customer_id = ? OR LOWER(customer_email) = LOWER(?)) AND status != 'Draft' ORDER BY created_at DESC"
    )
    .all(custId, user.email) as Record<string, unknown>[];
  const itemsStmt = db.prepare("SELECT * FROM quotation_items WHERE quotation_id = ? ORDER BY sort_order ASC");
  const quotations = rawQuotations.map((q) => ({
    ...q,
    items: itemsStmt.all(Number(q.id)),
  }));
  const appointments = db
    .prepare("SELECT * FROM appointments WHERE customer_id = ? ORDER BY scheduled_date ASC")
    .all(custId);
  const feedback = db
    .prepare("SELECT * FROM customer_feedback WHERE customer_id = ? ORDER BY created_at DESC")
    .all(custId);

  return NextResponse.json({ customer, properties, requests, quotations, appointments, feedback });
}

export async function POST(req: NextRequest) {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const db = getDb();
  const customer = db.prepare("SELECT id FROM customers WHERE user_id = ?").get(user.id) as { id: number } | undefined;
  if (!customer) return NextResponse.json({ error: "Customer profile not found" }, { status: 404 });

  if (body.action === "add_property") {
    db.prepare(
      "INSERT INTO customer_properties (customer_id, property_name, property_type, location, estimated_size, notes) VALUES (?, ?, ?, ?, ?, ?)"
    ).run(customer.id, body.propertyName, body.propertyType, body.location, body.estimatedSize || null, body.notes || null);
    logAudit({ user, action: "PORTAL_ADD_PROPERTY", entityType: "customer_property", entityId: customer.id });
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  if (body.action === "submit_feedback") {
    db.prepare(
      "INSERT INTO customer_feedback (customer_id, feedback_type, rating, subject, message) VALUES (?, ?, ?, ?, ?)"
    ).run(customer.id, body.feedbackType || "Feedback", body.rating || null, body.subject, body.message);
    logAudit({ user, action: "PORTAL_SUBMIT_FEEDBACK", entityType: "customer_feedback", entityId: customer.id });
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  if (body.action === "update_profile") {
    db.prepare("UPDATE customers SET phone = ?, whatsapp = ?, address = ?, company_name = ?, updated_at = datetime('now') WHERE id = ?").run(
      body.phone || "",
      body.whatsapp || "",
      body.address || "",
      body.companyName || null,
      customer.id
    );
    logAudit({ user, action: "PORTAL_UPDATE_PROFILE", entityType: "customer", entityId: customer.id });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
