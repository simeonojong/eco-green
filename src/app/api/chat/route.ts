import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser, isStaffRole } from "@/lib/auth";

const sendSchema = z.object({
  customerId: z.coerce.number().optional(),
  message: z.string().min(1).max(2000),
});

function getOrCreateCustomerForUser(db: ReturnType<typeof getDb>, userId: number, fullName: string, email: string) {
  let cust = db.prepare("SELECT id, full_name, company_name FROM customers WHERE user_id = ?").get(userId) as
    | { id: number; full_name: string; company_name: string | null }
    | undefined;
  if (!cust) {
    const res = db
      .prepare("INSERT INTO customers (user_id, full_name, customer_type, email, phone) VALUES (?, ?, 'Corporate', ?, '')")
      .run(userId, fullName, email);
    cust = { id: Number(res.lastInsertRowid), full_name: fullName, company_name: null };
  }
  return cust;
}

export async function GET(req: NextRequest) {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getDb();

  // STRICT ISOLATION: Customers can ONLY see their own private thread with Ecogreen Admins
  if (!isStaffRole(user)) {
    const cust = getOrCreateCustomerForUser(db, user.id, user.fullName, user.email);
    db.prepare("UPDATE chat_messages SET is_read_by_customer = 1 WHERE customer_id = ?").run(cust.id);
    const messages = db
      .prepare("SELECT * FROM chat_messages WHERE customer_id = ? ORDER BY created_at ASC, id ASC")
      .all(cust.id);
    return NextResponse.json({ customerId: cust.id, messages });
  }

  // Staff view: list all customer threads + messages for selected customer
  const requestedCid = Number(req.nextUrl.searchParams.get("customerId") || 0);
  const threads = db
    .prepare(
      `SELECT c.id as customer_id, c.full_name, c.company_name, c.email, c.phone,
              (SELECT message FROM chat_messages m WHERE m.customer_id = c.id ORDER BY m.id DESC LIMIT 1) as last_message,
              (SELECT created_at FROM chat_messages m WHERE m.customer_id = c.id ORDER BY m.id DESC LIMIT 1) as last_message_at,
              (SELECT COUNT(*) FROM chat_messages m WHERE m.customer_id = c.id AND m.sender_role = 'customer' AND m.is_read_by_admin = 0) as unread_count
       FROM customers c
       ORDER BY last_message_at DESC NULLS LAST, c.created_at DESC`
    )
    .all() as Record<string, unknown>[];

  const activeCustomerId = requestedCid || (threads[0] ? Number(threads[0].customer_id) : 0);
  let messages: Record<string, unknown>[] = [];
  if (activeCustomerId) {
    db.prepare("UPDATE chat_messages SET is_read_by_admin = 1 WHERE customer_id = ?").run(activeCustomerId);
    messages = db
      .prepare("SELECT * FROM chat_messages WHERE customer_id = ? ORDER BY created_at ASC, id ASC")
      .all(activeCustomerId) as Record<string, unknown>[];
  }

  return NextResponse.json({ threads, activeCustomerId, messages });
}

export async function POST(req: NextRequest) {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = sendSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Message cannot be empty." }, { status: 400 });
  }

  const db = getDb();

  if (!isStaffRole(user)) {
    // Customer can ONLY post to their own private Ecogreen support thread
    const cust = getOrCreateCustomerForUser(db, user.id, user.fullName, user.email);
    const res = db
      .prepare(
        `INSERT INTO chat_messages (customer_id, sender_user_id, sender_role, sender_name, message, is_read_by_customer, is_read_by_admin)
         VALUES (?, ?, 'customer', ?, ?, 1, 0)`
      )
      .run(cust.id, user.id, user.fullName, parsed.data.message.trim());

    const created = db.prepare("SELECT * FROM chat_messages WHERE id = ?").get(Number(res.lastInsertRowid));
    return NextResponse.json({ message: created }, { status: 201 });
  }

  // Staff replying to a customer thread
  const targetCustomerId = Number(parsed.data.customerId);
  if (!targetCustomerId) {
    return NextResponse.json({ error: "Please select a customer thread." }, { status: 400 });
  }

  const res = db
    .prepare(
      `INSERT INTO chat_messages (customer_id, sender_user_id, sender_role, sender_name, message, is_read_by_customer, is_read_by_admin)
       VALUES (?, ?, 'staff', ?, ?, 0, 1)`
    )
    .run(targetCustomerId, user.id, `${user.fullName} (${user.roleName})`, parsed.data.message.trim());

  const created = db.prepare("SELECT * FROM chat_messages WHERE id = ?").get(Number(res.lastInsertRowid));
  return NextResponse.json({ message: created }, { status: 201 });
}
