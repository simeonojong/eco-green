import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser, hasPermission, logAudit } from "@/lib/auth";

export async function GET() {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "dashboard.view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const db = getDb();
  const settings = db.prepare("SELECT * FROM company_settings WHERE id = 1").get();
  return NextResponse.json({ settings });
}

export async function PATCH(req: NextRequest) {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "settings.manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const db = getDb();

  const allowedFields = [
    "company_name",
    "legal_name",
    "slogan",
    "alt_headline",
    "address",
    "operating_hours",
    "phone_primary",
    "phone_secondary",
    "whatsapp_number",
    "whatsapp_prefill",
    "whatsapp_api_enabled",
    "email_general",
    "email_quotations",
    "email_careers",
    "website_domain",
    "mcc_ppp_designation",
    "google_maps_embed_url",
    "facebook_url",
    "linkedin_url",
    "instagram_url",
    "customer_portal_enabled",
    "show_testimonials",
    "show_projects",
    "email_configured",
    "ga_measurement_id",
  ];

  const updates: string[] = [];
  const values: (string | number)[] = [];

  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      updates.push(`${field} = ?`);
      values.push(typeof body[field] === "boolean" ? (body[field] ? 1 : 0) : body[field]);
    }
  }

  if (updates.length > 0) {
    updates.push("updated_at = datetime('now')");
    db.prepare(`UPDATE company_settings SET ${updates.join(", ")} WHERE id = 1`).run(...values);
    logAudit({ user, action: "UPDATE_COMPANY_SETTINGS", entityType: "company_settings", entityId: 1, details: body });
  }

  const settings = db.prepare("SELECT * FROM company_settings WHERE id = 1").get();
  return NextResponse.json({ settings });
}
