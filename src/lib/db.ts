import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

const DB_PATH = process.env.SQLITE_DB_PATH
  ? path.resolve(process.cwd(), process.env.SQLITE_DB_PATH)
  : process.env.VERCEL
    ? "/tmp/ecogreen.db"
    : path.resolve(process.cwd(), "data", "ecogreen.db");

declare global {
  // eslint-disable-next-line no-var
  var __ecogreenDb: DatabaseSync | undefined;
}

export function getDb(): DatabaseSync {
  if (globalThis.__ecogreenDb) {
    return globalThis.__ecogreenDb;
  }

  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  initializeSchema(db);
  globalThis.__ecogreenDb = db;
  return db;
}

export function initializeSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS roles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS permissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      module TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS role_permissions (
      role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
      permission_id INTEGER NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
      PRIMARY KEY (role_id, permission_id)
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      phone TEXT,
      role_id INTEGER NOT NULL REFERENCES roles(id),
      is_active INTEGER NOT NULL DEFAULT 1,
      last_login_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS company_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      company_name TEXT NOT NULL DEFAULT 'Ecogreen',
      legal_name TEXT NOT NULL DEFAULT 'ECO-GREEN Environmental & Waste Solutions Inc.',
      slogan TEXT NOT NULL DEFAULT 'Cleaner Spaces. Healthier Communities.',
      alt_headline TEXT NOT NULL DEFAULT 'Professional Cleaning. Sustainable Solutions.',
      established_year INTEGER NOT NULL DEFAULT 2023,
      address TEXT NOT NULL DEFAULT 'Crown Prince Plaza, Congo Town, Tubman Blvd, Monrovia, Liberia',
      operating_hours TEXT NOT NULL DEFAULT 'Monday – Friday, 8:00 AM – 5:00 PM',
      phone_primary TEXT DEFAULT '',
      phone_secondary TEXT DEFAULT '',
      whatsapp_number TEXT DEFAULT '',
      whatsapp_prefill TEXT DEFAULT 'Hello Ecogreen, I am interested in your professional cleaning and environmental management services. I would like to request more information and a quotation.',
      whatsapp_api_enabled INTEGER NOT NULL DEFAULT 0,
      email_general TEXT DEFAULT '',
      email_quotations TEXT DEFAULT '',
      email_careers TEXT DEFAULT '',
      website_domain TEXT DEFAULT '',
      mcc_ppp_designation TEXT DEFAULT 'Officially designated under the Monrovia City Corporation (MCC) Public-Private Partnership (PPP) Framework for District 7, Zone 1.',
      google_maps_embed_url TEXT DEFAULT '',
      facebook_url TEXT DEFAULT '',
      linkedin_url TEXT DEFAULT '',
      instagram_url TEXT DEFAULT '',
      customer_portal_enabled INTEGER NOT NULL DEFAULT 1,
      show_testimonials INTEGER NOT NULL DEFAULT 0,
      show_projects INTEGER NOT NULL DEFAULT 1,
      email_configured INTEGER NOT NULL DEFAULT 0,
      ga_measurement_id TEXT DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS website_pages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      hero_headline TEXT,
      hero_subtext TEXT,
      meta_title TEXT,
      meta_description TEXT,
      content_json TEXT DEFAULT '{}',
      is_published INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      pillar TEXT NOT NULL DEFAULT 'Core Services',
      short_description TEXT NOT NULL,
      overview TEXT NOT NULL,
      scope_json TEXT NOT NULL DEFAULT '[]',
      benefits_json TEXT NOT NULL DEFAULT '[]',
      target_customers_json TEXT NOT NULL DEFAULT '[]',
      process_json TEXT NOT NULL DEFAULT '[]',
      faqs_json TEXT NOT NULL DEFAULT '[]',
      safety_note TEXT DEFAULT '',
      image_url TEXT NOT NULL,
      icon_name TEXT NOT NULL DEFAULT 'Sparkles',
      meta_title TEXT,
      meta_description TEXT,
      display_order INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS industries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      service_focus TEXT NOT NULL,
      icon_name TEXT NOT NULL DEFAULT 'Building2',
      display_order INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      full_name TEXT NOT NULL,
      company_name TEXT,
      customer_type TEXT NOT NULL DEFAULT 'Residential',
      email TEXT,
      phone TEXT NOT NULL,
      whatsapp TEXT,
      address TEXT,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS customer_properties (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      property_name TEXT NOT NULL,
      property_type TEXT NOT NULL,
      location TEXT NOT NULL,
      estimated_size TEXT,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS service_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference_number TEXT NOT NULL UNIQUE,
      customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
      full_name TEXT NOT NULL,
      company_name TEXT,
      customer_type TEXT NOT NULL DEFAULT 'Residential',
      phone TEXT NOT NULL,
      email TEXT,
      whatsapp TEXT,
      service_id INTEGER REFERENCES services(id) ON DELETE SET NULL,
      service_name TEXT NOT NULL,
      property_type TEXT NOT NULL,
      property_location TEXT NOT NULL,
      estimated_size TEXT,
      preferred_date TEXT,
      service_frequency TEXT NOT NULL DEFAULT 'One-time service',
      additional_requirements TEXT,
      preferred_contact_method TEXT NOT NULL DEFAULT 'Phone',
      is_corporate_contract INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'New Inquiry',
      assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL,
      internal_notes TEXT DEFAULT '',
      follow_up_date TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS request_attachments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      service_request_id INTEGER NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
      file_name TEXT NOT NULL,
      file_path TEXT NOT NULL,
      mime_type TEXT,
      file_size INTEGER,
      uploaded_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS inquiry_communications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      service_request_id INTEGER NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      channel TEXT NOT NULL DEFAULT 'Phone',
      summary TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS quotations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quotation_number TEXT NOT NULL UNIQUE,
      service_request_id INTEGER REFERENCES service_requests(id) ON DELETE SET NULL,
      customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
      customer_name TEXT NOT NULL,
      customer_company TEXT,
      customer_email TEXT,
      customer_phone TEXT,
      customer_address TEXT,
      service_description TEXT NOT NULL,
      currency TEXT NOT NULL DEFAULT 'USD',
      subtotal REAL NOT NULL DEFAULT 0,
      discount_amount REAL NOT NULL DEFAULT 0,
      tax_rate REAL NOT NULL DEFAULT 0,
      tax_amount REAL NOT NULL DEFAULT 0,
      total_amount REAL NOT NULL DEFAULT 0,
      payment_terms TEXT DEFAULT 'Net 15 days upon invoice',
      service_duration TEXT DEFAULT 'As agreed in service schedule',
      valid_until TEXT,
      terms_and_conditions TEXT,
      approved_by TEXT,
      status TEXT NOT NULL DEFAULT 'Draft',
      revision_number INTEGER NOT NULL DEFAULT 1,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS quotation_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quotation_id INTEGER NOT NULL REFERENCES quotations(id) ON DELETE CASCADE,
      description TEXT NOT NULL,
      quantity REAL NOT NULL DEFAULT 1,
      unit TEXT DEFAULT 'Service',
      unit_price REAL NOT NULL DEFAULT 0,
      line_total REAL NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS quotation_revisions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quotation_id INTEGER NOT NULL REFERENCES quotations(id) ON DELETE CASCADE,
      revision_number INTEGER NOT NULL,
      snapshot_json TEXT NOT NULL,
      change_note TEXT,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS appointments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      service_request_id INTEGER REFERENCES service_requests(id) ON DELETE SET NULL,
      customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
      appointment_type TEXT NOT NULL DEFAULT 'Site Assessment',
      title TEXT NOT NULL,
      location TEXT NOT NULL,
      scheduled_date TEXT NOT NULL,
      scheduled_time TEXT,
      assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL,
      status TEXT NOT NULL DEFAULT 'Scheduled',
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      service_category TEXT NOT NULL,
      location TEXT NOT NULL,
      completion_date TEXT,
      summary TEXT NOT NULL,
      description TEXT NOT NULL,
      cover_image TEXT NOT NULL,
      is_verified INTEGER NOT NULL DEFAULT 1,
      is_published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS project_images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      image_url TEXT NOT NULL,
      caption TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS testimonials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_name TEXT NOT NULL,
      organization TEXT,
      position TEXT,
      photo_url TEXT,
      feedback TEXT NOT NULL,
      rating INTEGER DEFAULT 5,
      is_verified INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS article_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS articles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      category_id INTEGER REFERENCES article_categories(id) ON DELETE SET NULL,
      excerpt TEXT NOT NULL,
      content TEXT NOT NULL,
      featured_image TEXT,
      author_name TEXT NOT NULL DEFAULT 'Ecogreen Editorial Team',
      meta_description TEXT,
      is_published INTEGER NOT NULL DEFAULT 0,
      published_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS job_listings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      department TEXT NOT NULL,
      location TEXT NOT NULL DEFAULT 'Monrovia, Liberia',
      employment_type TEXT NOT NULL DEFAULT 'Full-time',
      summary TEXT NOT NULL,
      responsibilities_json TEXT NOT NULL DEFAULT '[]',
      requirements_json TEXT NOT NULL DEFAULT '[]',
      closing_date TEXT,
      is_published INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS job_applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      job_listing_id INTEGER REFERENCES job_listings(id) ON DELETE SET NULL,
      position_title TEXT NOT NULL,
      full_name TEXT NOT NULL,
      email TEXT,
      phone TEXT NOT NULL,
      residential_location TEXT NOT NULL,
      work_experience TEXT NOT NULL,
      availability TEXT NOT NULL,
      cv_file_path TEXT,
      supporting_doc_path TEXT,
      status TEXT NOT NULL DEFAULT 'New',
      internal_notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      inquiry_type TEXT NOT NULL DEFAULT 'General',
      full_name TEXT NOT NULL,
      company_name TEXT,
      email TEXT,
      phone TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Unread',
      assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS faqs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      question TEXT NOT NULL,
      answer TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'General',
      display_order INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS notification_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      channel TEXT NOT NULL DEFAULT 'Email',
      subject TEXT,
      body_template TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      link TEXT,
      is_read INTEGER NOT NULL DEFAULT 0,
      dedup_key TEXT UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS delivery_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      channel TEXT NOT NULL,
      recipient TEXT NOT NULL,
      template_code TEXT,
      subject TEXT,
      status TEXT NOT NULL DEFAULT 'Queued',
      attempts INTEGER NOT NULL DEFAULT 1,
      error_message TEXT,
      dedup_key TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS media_files (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      file_name TEXT NOT NULL,
      file_path TEXT NOT NULL UNIQUE,
      mime_type TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Operations',
      alt_text TEXT,
      is_verified_ecogreen INTEGER NOT NULL DEFAULT 1,
      uploaded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      user_email TEXT,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      details_json TEXT DEFAULT '{}',
      ip_address TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS customer_feedback (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER REFERENCES customers(id) ON DELETE CASCADE,
      service_request_id INTEGER REFERENCES service_requests(id) ON DELETE SET NULL,
      feedback_type TEXT NOT NULL DEFAULT 'Feedback',
      rating INTEGER,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Open',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS client_jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      job_number TEXT NOT NULL UNIQUE,
      customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      service_request_id INTEGER REFERENCES service_requests(id) ON DELETE SET NULL,
      quotation_id INTEGER REFERENCES quotations(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      service_type TEXT NOT NULL,
      job_category TEXT NOT NULL DEFAULT 'One-Time',
      status TEXT NOT NULL DEFAULT 'Work To Be Done',
      location TEXT NOT NULL,
      scheduled_date TEXT,
      completed_date TEXT,
      retainer_cycle TEXT,
      contract_amount REAL NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'USD',
      due_date TEXT,
      supervisor_notes TEXT DEFAULT '',
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS financial_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      receipt_number TEXT NOT NULL UNIQUE,
      customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      job_id INTEGER REFERENCES client_jobs(id) ON DELETE SET NULL,
      amount REAL NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'USD',
      payment_method TEXT NOT NULL DEFAULT 'Bank Transfer',
      payment_date TEXT NOT NULL,
      reference_code TEXT,
      notes TEXT,
      recorded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_client_jobs_customer ON client_jobs(customer_id);
    CREATE INDEX IF NOT EXISTS idx_client_jobs_status ON client_jobs(status);
    CREATE INDEX IF NOT EXISTS idx_financial_payments_customer ON financial_payments(customer_id);
    CREATE INDEX IF NOT EXISTS idx_financial_payments_job ON financial_payments(job_id);

    CREATE INDEX IF NOT EXISTS idx_service_requests_status ON service_requests(status);
    CREATE INDEX IF NOT EXISTS idx_service_requests_created ON service_requests(created_at);
    CREATE INDEX IF NOT EXISTS idx_quotations_status ON quotations(status);
    CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(scheduled_date);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at);

    CREATE TABLE IF NOT EXISTS chat_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      sender_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      sender_role TEXT NOT NULL CHECK (sender_role IN ('customer', 'staff')),
      sender_name TEXT NOT NULL,
      message TEXT NOT NULL,
      is_read_by_admin INTEGER NOT NULL DEFAULT 0,
      is_read_by_customer INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS lifecycle_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER REFERENCES customers(id) ON DELETE CASCADE,
      service_request_id INTEGER REFERENCES service_requests(id) ON DELETE SET NULL,
      job_id INTEGER REFERENCES client_jobs(id) ON DELETE SET NULL,
      stage TEXT NOT NULL,
      title TEXT NOT NULL,
      details TEXT DEFAULT '',
      actor_name TEXT NOT NULL DEFAULT 'System',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_chat_customer ON chat_messages(customer_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_lifecycle_customer ON lifecycle_events(customer_id, created_at);
  `);

  const userCols = db.prepare("PRAGMA table_info(users)").all() as { name: string }[];
  if (!userCols.some((c) => c.name === "avatar_url")) {
    try {
      db.exec("ALTER TABLE users ADD COLUMN avatar_url TEXT DEFAULT '';");
    } catch {
      // Column already added by a concurrent worker
    }
  }
}
