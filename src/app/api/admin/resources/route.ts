import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser, hasPermission, logAudit } from "@/lib/auth";

const RESOURCE_PERMS: Record<string, string> = {
  services: "content.manage",
  projects: "content.manage",
  testimonials: "testimonials.manage",
  articles: "articles.manage",
  jobs: "careers.manage",
  faqs: "content.manage",
  appointments: "appointments.manage",
  customers: "customers.manage",
  users: "users.manage",
  media: "content.manage",
  audit_logs: "audit.view",
  delivery_logs: "notifications.view",
};

function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function GET(req: NextRequest) {
  ensureSeeded();
  const user = await getSessionUser();
  const resource = req.nextUrl.searchParams.get("resource") || "";
  const reqPerm = RESOURCE_PERMS[resource];
  if (!user || !reqPerm || !hasPermission(user, reqPerm)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const db = getDb();
  switch (resource) {
    case "services":
      return NextResponse.json({ items: db.prepare("SELECT * FROM services ORDER BY display_order ASC").all() });
    case "projects":
      return NextResponse.json({ items: db.prepare("SELECT * FROM projects ORDER BY created_at DESC").all() });
    case "testimonials":
      return NextResponse.json({ items: db.prepare("SELECT * FROM testimonials ORDER BY created_at DESC").all() });
    case "articles":
      return NextResponse.json({
        items: db
          .prepare(
            `SELECT a.*, c.name as category_name FROM articles a
             LEFT JOIN article_categories c ON a.category_id = c.id
             ORDER BY a.created_at DESC`
          )
          .all(),
        categories: db.prepare("SELECT * FROM article_categories ORDER BY name ASC").all(),
      });
    case "jobs":
      return NextResponse.json({ items: db.prepare("SELECT * FROM job_listings ORDER BY created_at DESC").all() });
    case "faqs":
      return NextResponse.json({ items: db.prepare("SELECT * FROM faqs ORDER BY display_order ASC").all() });
    case "appointments":
      return NextResponse.json({
        items: db
          .prepare(
            `SELECT a.*, u.full_name as assigned_name FROM appointments a
             LEFT JOIN users u ON a.assigned_to = u.id
             ORDER BY a.scheduled_date ASC`
          )
          .all(),
      });
    case "customers":
      return NextResponse.json({
        items: db.prepare("SELECT * FROM customers ORDER BY created_at DESC").all(),
      });
    case "users":
      return NextResponse.json({
        items: db
          .prepare(
            `SELECT u.id, u.email, u.full_name, u.phone, u.is_active, u.last_login_at, u.created_at,
                    r.id as role_id, r.slug as role_slug, r.name as role_name
             FROM users u JOIN roles r ON u.role_id = r.id ORDER BY u.id ASC`
          )
          .all(),
        roles: db.prepare("SELECT * FROM roles ORDER BY id ASC").all(),
      });
    case "media":
      return NextResponse.json({ items: db.prepare("SELECT * FROM media_files ORDER BY created_at DESC").all() });
    case "audit_logs":
      return NextResponse.json({ items: db.prepare("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 100").all() });
    case "delivery_logs":
      return NextResponse.json({
        items: db.prepare("SELECT * FROM delivery_logs ORDER BY created_at DESC LIMIT 100").all(),
        templates: db.prepare("SELECT * FROM notification_templates ORDER BY id ASC").all(),
      });
    default:
      return NextResponse.json({ error: "Unknown resource" }, { status: 400 });
  }
}

export async function POST(req: NextRequest) {
  ensureSeeded();
  const user = await getSessionUser();
  const body = await req.json();
  const resource = String(body.resource || "");
  const reqPerm = RESOURCE_PERMS[resource];
  if (!user || !reqPerm || !hasPermission(user, reqPerm)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const db = getDb();
  const d = body.data || {};

  switch (resource) {
    case "projects": {
      const slug = slugify(d.title || "project") + "-" + Date.now().toString().slice(-4);
      const res = db
        .prepare(
          `INSERT INTO projects (slug, title, service_category, location, completion_date, summary, description, cover_image, is_verified, is_published)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
        )
        .run(
          slug, d.title, d.service_category || "Waste Collection & Disposal",
          d.location || "Monrovia, Liberia", d.completion_date || "",
          d.summary || "", d.description || d.summary || "",
          d.cover_image || "/images/ecogreen/ops-truck-medical-center.jpg",
          d.is_published ? 1 : 0
        );
      logAudit({ user, action: "CREATE_PROJECT", entityType: "project", entityId: Number(res.lastInsertRowid) });
      return NextResponse.json({ id: Number(res.lastInsertRowid) }, { status: 201 });
    }
    case "testimonials": {
      const res = db
        .prepare(
          `INSERT INTO testimonials (customer_name, organization, position, feedback, rating, is_verified, is_published)
           VALUES (?, ?, ?, ?, ?, 1, ?)`
        )
        .run(d.customer_name, d.organization || null, d.position || null, d.feedback, Number(d.rating || 5), d.is_published ? 1 : 0);
      logAudit({ user, action: "CREATE_TESTIMONIAL", entityType: "testimonial", entityId: Number(res.lastInsertRowid) });
      return NextResponse.json({ id: Number(res.lastInsertRowid) }, { status: 201 });
    }
    case "articles": {
      const slug = slugify(d.title || "article") + "-" + Date.now().toString().slice(-4);
      const res = db
        .prepare(
          `INSERT INTO articles (slug, title, category_id, excerpt, content, featured_image, author_name, meta_description, is_published, published_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CASE WHEN ? = 1 THEN datetime('now') ELSE NULL END)`
        )
        .run(
          slug, d.title, d.category_id || null, d.excerpt || "", d.content || "",
          d.featured_image || "/images/ecogreen/ops-truck-crew.jpg",
          d.author_name || user.fullName, d.meta_description || d.excerpt || "",
          d.is_published ? 1 : 0, d.is_published ? 1 : 0
        );
      logAudit({ user, action: "CREATE_ARTICLE", entityType: "article", entityId: Number(res.lastInsertRowid) });
      return NextResponse.json({ id: Number(res.lastInsertRowid) }, { status: 201 });
    }
    case "jobs": {
      const slug = slugify(d.title || "role") + "-" + Date.now().toString().slice(-4);
      const res = db
        .prepare(
          `INSERT INTO job_listings (slug, title, department, location, employment_type, summary, responsibilities_json, requirements_json, closing_date, is_published)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          slug, d.title, d.department || "Operations", d.location || "Monrovia, Liberia",
          d.employment_type || "Full-time", d.summary || "",
          JSON.stringify(d.responsibilities || []), JSON.stringify(d.requirements || []),
          d.closing_date || null, d.is_published ? 1 : 0
        );
      logAudit({ user, action: "CREATE_JOB", entityType: "job_listing", entityId: Number(res.lastInsertRowid) });
      return NextResponse.json({ id: Number(res.lastInsertRowid) }, { status: 201 });
    }
    case "faqs": {
      const res = db
        .prepare("INSERT INTO faqs (question, answer, category, is_published) VALUES (?, ?, ?, 1)")
        .run(d.question, d.answer, d.category || "General");
      logAudit({ user, action: "CREATE_FAQ", entityType: "faq", entityId: Number(res.lastInsertRowid) });
      return NextResponse.json({ id: Number(res.lastInsertRowid) }, { status: 201 });
    }
    case "appointments": {
      const res = db
        .prepare(
          `INSERT INTO appointments (service_request_id, customer_id, appointment_type, title, location, scheduled_date, scheduled_time, assigned_to, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          d.service_request_id || null, d.customer_id || null, d.appointment_type || "Site Assessment",
          d.title, d.location, d.scheduled_date, d.scheduled_time || "09:00 AM",
          d.assigned_to || user.id, d.notes || null
        );
      if (d.service_request_id) {
        const nextStatus = d.appointment_type === "Site Assessment" ? "Assessment Scheduled" : "Service Scheduled";
        db.prepare("UPDATE service_requests SET status = ?, updated_at = datetime('now') WHERE id = ?").run(
          nextStatus, Number(d.service_request_id)
        );
      }
      logAudit({ user, action: "CREATE_APPOINTMENT", entityType: "appointment", entityId: Number(res.lastInsertRowid) });
      return NextResponse.json({ id: Number(res.lastInsertRowid) }, { status: 201 });
    }
    case "users": {
      const hash = bcrypt.hashSync(d.password || "Ecogreen@2026!", 10);
      const res = db
        .prepare("INSERT INTO users (email, password_hash, full_name, phone, role_id) VALUES (?, ?, ?, ?, ?)")
        .run(d.email, hash, d.full_name, d.phone || null, Number(d.role_id));
      logAudit({ user, action: "CREATE_USER", entityType: "user", entityId: Number(res.lastInsertRowid), details: { email: d.email } });
      return NextResponse.json({ id: Number(res.lastInsertRowid) }, { status: 201 });
    }
    default:
      return NextResponse.json({ error: "Create not supported for this resource" }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  ensureSeeded();
  const user = await getSessionUser();
  const body = await req.json();
  const resource = String(body.resource || "");
  const id = Number(body.id);
  const reqPerm = RESOURCE_PERMS[resource];
  if (!user || !reqPerm || !hasPermission(user, reqPerm)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const db = getDb();
  const d = body.data || {};

  switch (resource) {
    case "services":
      db.prepare(
        `UPDATE services SET name = COALESCE(?, name), short_description = COALESCE(?, short_description),
         overview = COALESCE(?, overview), is_published = COALESCE(?, is_published), updated_at = datetime('now') WHERE id = ?`
      ).run(d.name ?? null, d.short_description ?? null, d.overview ?? null, d.is_published !== undefined ? (d.is_published ? 1 : 0) : null, id);
      break;
    case "projects":
      db.prepare("UPDATE projects SET is_published = ?, updated_at = datetime('now') WHERE id = ?").run(d.is_published ? 1 : 0, id);
      break;
    case "testimonials":
      db.prepare("UPDATE testimonials SET is_published = ? WHERE id = ?").run(d.is_published ? 1 : 0, id);
      break;
    case "articles":
      db.prepare("UPDATE articles SET is_published = ?, published_at = CASE WHEN ? = 1 THEN COALESCE(published_at, datetime('now')) ELSE published_at END WHERE id = ?").run(d.is_published ? 1 : 0, d.is_published ? 1 : 0, id);
      break;
    case "jobs":
      db.prepare("UPDATE job_listings SET is_published = ?, updated_at = datetime('now') WHERE id = ?").run(d.is_published ? 1 : 0, id);
      break;
    case "appointments":
      db.prepare("UPDATE appointments SET status = ?, updated_at = datetime('now') WHERE id = ?").run(d.status, id);
      break;
    case "users":
      db.prepare("UPDATE users SET is_active = COALESCE(?, is_active), role_id = COALESCE(?, role_id) WHERE id = ?").run(
        d.is_active !== undefined ? (d.is_active ? 1 : 0) : null,
        d.role_id ?? null,
        id
      );
      break;
    default:
      return NextResponse.json({ error: "Update not supported" }, { status: 400 });
  }

  logAudit({ user, action: `UPDATE_${resource.toUpperCase()}`, entityType: resource, entityId: id, details: d });
  return NextResponse.json({ ok: true });
}
