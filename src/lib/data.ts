import { getDb } from "./db";
import { ensureSeeded } from "./seed";

export interface CompanySettings {
  id: number;
  company_name: string;
  legal_name: string;
  slogan: string;
  alt_headline: string;
  established_year: number;
  address: string;
  operating_hours: string;
  phone_primary: string;
  phone_secondary: string;
  whatsapp_number: string;
  whatsapp_prefill: string;
  whatsapp_api_enabled: number;
  email_general: string;
  email_quotations: string;
  email_careers: string;
  website_domain: string;
  mcc_ppp_designation: string;
  google_maps_embed_url: string;
  facebook_url: string;
  linkedin_url: string;
  instagram_url: string;
  customer_portal_enabled: number;
  show_testimonials: number;
  show_projects: number;
  email_configured: number;
  ga_measurement_id: string;
}

export interface ServiceRecord {
  id: number;
  slug: string;
  name: string;
  pillar: string;
  short_description: string;
  overview: string;
  scope: string[];
  benefits: string[];
  target_customers: string[];
  process: { step: string; detail: string }[];
  faqs: { q: string; a: string }[];
  safety_note: string;
  image_url: string;
  icon_name: string;
  meta_title: string;
  meta_description: string;
  display_order: number;
  is_published: number;
}

export function getCompanySettings(): CompanySettings {
  ensureSeeded();
  const db = getDb();
  const row = db.prepare("SELECT * FROM company_settings WHERE id = 1").get() as Record<string, unknown>;
  return { ...row } as unknown as CompanySettings;
}

export function getPublishedServices(): ServiceRecord[] {
  ensureSeeded();
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM services WHERE is_published = 1 ORDER BY display_order ASC, id ASC")
    .all() as Record<string, unknown>[];
  return rows.map(parseServiceRow);
}

export function getServiceBySlug(slug: string): ServiceRecord | null {
  ensureSeeded();
  const db = getDb();
  const row = db.prepare("SELECT * FROM services WHERE slug = ? AND is_published = 1").get(slug) as
    | Record<string, unknown>
    | undefined;
  return row ? parseServiceRow(row) : null;
}

function parseServiceRow(r: Record<string, unknown>): ServiceRecord {
  return {
    id: Number(r.id),
    slug: String(r.slug),
    name: String(r.name),
    pillar: String(r.pillar),
    short_description: String(r.short_description),
    overview: String(r.overview),
    scope: safeParse(r.scope_json, []),
    benefits: safeParse(r.benefits_json, []),
    target_customers: safeParse(r.target_customers_json, []),
    process: safeParse(r.process_json, []),
    faqs: safeParse(r.faqs_json, []),
    safety_note: String(r.safety_note ?? ""),
    image_url: String(r.image_url),
    icon_name: String(r.icon_name),
    meta_title: String(r.meta_title ?? r.name),
    meta_description: String(r.meta_description ?? r.short_description),
    display_order: Number(r.display_order ?? 0),
    is_published: Number(r.is_published ?? 1),
  };
}

function safeParse<T>(val: unknown, fallback: T): T {
  try {
    return typeof val === "string" ? JSON.parse(val) : fallback;
  } catch {
    return fallback;
  }
}

export function getIndustries() {
  ensureSeeded();
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM industries WHERE is_published = 1 ORDER BY display_order ASC")
    .all() as Record<string, unknown>[];
  return rows.map((r) => ({ ...r })) as {
    id: number;
    slug: string;
    name: string;
    description: string;
    service_focus: string;
    icon_name: string;
  }[];
}

export function getPublishedProjects() {
  ensureSeeded();
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM projects WHERE is_published = 1 AND is_verified = 1 ORDER BY id ASC")
    .all() as Record<string, unknown>[];
  return rows.map((r) => ({ ...r })) as {
    id: number;
    slug: string;
    title: string;
    service_category: string;
    location: string;
    completion_date: string;
    summary: string;
    description: string;
    cover_image: string;
  }[];
}

export function getPublishedTestimonials() {
  ensureSeeded();
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM testimonials WHERE is_published = 1 AND is_verified = 1 ORDER BY created_at DESC")
    .all() as Record<string, unknown>[];
  return rows.map((r) => ({ ...r })) as {
    id: number;
    customer_name: string;
    organization: string | null;
    position: string | null;
    photo_url: string | null;
    feedback: string;
    rating: number;
  }[];
}

export function getPublishedFaqs() {
  ensureSeeded();
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM faqs WHERE is_published = 1 ORDER BY display_order ASC, id ASC")
    .all() as Record<string, unknown>[];
  return rows.map((r) => ({ ...r })) as { id: number; question: string; answer: string; category: string }[];
}

export function getPublishedArticles() {
  ensureSeeded();
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT a.*, c.name as category_name, c.slug as category_slug
       FROM articles a
       LEFT JOIN article_categories c ON a.category_id = c.id
       WHERE a.is_published = 1
       ORDER BY a.published_at DESC, a.id DESC`
    )
    .all() as Record<string, unknown>[];
  return rows.map((r) => ({ ...r })) as {
    id: number;
    slug: string;
    title: string;
    excerpt: string;
    content: string;
    featured_image: string | null;
    author_name: string;
    published_at: string;
    category_name: string | null;
    category_slug: string | null;
    meta_description: string | null;
  }[];
}

export function getArticleBySlug(slug: string) {
  ensureSeeded();
  const db = getDb();
  const row = db
    .prepare(
      `SELECT a.*, c.name as category_name, c.slug as category_slug
       FROM articles a
       LEFT JOIN article_categories c ON a.category_id = c.id
       WHERE a.slug = ? AND a.is_published = 1`
    )
    .get(slug) as Record<string, unknown> | undefined;
  return row
    ? ({ ...row } as {
        id: number;
        slug: string;
        title: string;
        excerpt: string;
        content: string;
        featured_image: string | null;
        author_name: string;
        published_at: string;
        category_name: string | null;
        meta_description: string | null;
      })
    : undefined;
}

export function getPublishedJobs() {
  ensureSeeded();
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM job_listings WHERE is_published = 1 ORDER BY created_at DESC")
    .all() as Record<string, unknown>[];
  return rows.map((r) => ({
    id: Number(r.id),
    slug: String(r.slug),
    title: String(r.title),
    department: String(r.department),
    location: String(r.location),
    employment_type: String(r.employment_type),
    summary: String(r.summary),
    responsibilities: safeParse<string[]>(r.responsibilities_json, []),
    requirements: safeParse<string[]>(r.requirements_json, []),
    closing_date: r.closing_date ? String(r.closing_date) : null,
  }));
}

export function buildWhatsAppLink(settings: CompanySettings, customMessage?: string): string | null {
  const cleaned = (settings.whatsapp_number || "").replace(/[^0-9]/g, "");
  if (!cleaned) return null;
  const text = encodeURIComponent(customMessage || settings.whatsapp_prefill);
  return `https://wa.me/${cleaned}?text=${text}`;
}
