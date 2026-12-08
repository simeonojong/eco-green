import { neon } from "@neondatabase/serverless";

export interface CloudServiceRequest {
  id: number;
  reference_number: string;
  source_form: string;
  full_name: string;
  company_name: string | null;
  customer_type: string;
  phone: string;
  email: string | null;
  whatsapp: string | null;
  service_name: string;
  property_type: string;
  property_location: string;
  estimated_size: string | null;
  preferred_date: string | null;
  service_frequency: string;
  additional_requirements: string | null;
  preferred_contact_method: string;
  is_corporate_contract: boolean;
  status: string;
  workflow_stage: string;
  routed_to_role: string;
  tech_visible: boolean;
  assigned_team: string | null;
  assessment_date: string | null;
  receptionist_notes: string | null;
  assessment_findings: string | null;
  ceo_price: number | null;
  ceo_currency: string;
  ceo_notes: string | null;
  quotation_number: string | null;
  portal_email: string | null;
  portal_user_created: boolean;
  client_decision: string | null;
  payment_status: string;
  amount_paid: number;
  work_progress: number;
  scheduled_work_date: string | null;
  last_followup_at: string | null;
  delivery_summary: string | null;
  created_at: string;
  updated_at: string;
}

export interface CloudPortalUser {
  id: number;
  email: string;
  password_hash: string;
  full_name: string;
  company_name: string | null;
  phone: string | null;
  whatsapp: string | null;
  address: string | null;
  role_slug: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CloudPayment {
  id: number;
  receipt_number: string;
  request_id: number;
  customer_email: string | null;
  amount: number;
  currency: string;
  payment_method: string;
  payment_date: string;
  reference_code: string | null;
  notes: string | null;
  recorded_by: string;
  created_at: string;
}

export interface CloudContactMessage {
  id: number;
  full_name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  status: string;
  handled_by: string | null;
  created_at: string;
}

export interface CloudJobApplication {
  id: number;
  job_title: string;
  full_name: string;
  email: string;
  phone: string;
  location: string | null;
  cover_note: string | null;
  cv_file_name: string | null;
  status: string;
  created_at: string;
}

export interface CloudWorkflowEvent {
  id: number;
  request_id: number;
  actor_name: string;
  actor_role: string;
  action: string;
  note: string | null;
  created_at: string;
}

export interface CloudQuotationItem {
  description: string;
  quantity: number;
  unit: string;
  unit_price: number;
  line_total: number;
}

export interface CloudQuotation {
  id: number;
  quotation_number: string;
  service_request_id: number | null;
  customer_name: string;
  customer_company: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  customer_address: string | null;
  service_description: string;
  currency: string;
  subtotal: number;
  discount_amount: number;
  tax_rate: number;
  tax_amount: number;
  total_amount: number;
  payment_terms: string | null;
  service_duration: string | null;
  valid_until: string | null;
  terms_and_conditions: string | null;
  approved_by: string | null;
  status: string;
  revision_number: number;
  items_json: string;
  portal_email: string | null;
  created_at: string;
  updated_at: string;
  items?: CloudQuotationItem[];
}

export interface CloudCommsSettings {
  email_enabled: boolean;
  email_provider: string;
  resend_api_key: string;
  email_from: string;
  company_notification_email: string;
  sms_enabled: boolean;
  sms_provider: string;
  sms_account_sid: string;
  sms_auth_token: string;
  sms_from_number: string;
  sms_webhook_url: string;
  whatsapp_enabled: boolean;
  whatsapp_business_number: string;
  whatsapp_phone_number_id: string;
  whatsapp_api_token: string;
  whatsapp_auto_send: boolean;
  newsletter_auto_subscribe_clients: boolean;
  newsletter_auto_welcome_enabled: boolean;
  newsletter_welcome_subject: string;
  newsletter_welcome_body: string;
  newsletter_cadence: string;
}

export interface CloudNewsletterSubscriber {
  id: number;
  email: string;
  full_name: string | null;
  source: string;
  is_subscribed: boolean;
  created_at: string;
}

export interface CloudNewsletterCampaign {
  id: number;
  subject: string;
  body: string;
  recipients_count: number;
  sent_by: string;
  status: string;
  created_at: string;
}

let schemaReady = false;

export function hasCloudDb(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not configured");
  return neon(url);
}

export async function ensureCloudSchema() {
  if (!hasCloudDb() || schemaReady) return;
  const sql = getSql();

  await sql`
    CREATE TABLE IF NOT EXISTS cloud_service_requests (
      id SERIAL PRIMARY KEY,
      reference_number TEXT NOT NULL UNIQUE,
      source_form TEXT NOT NULL DEFAULT 'Quotation Form',
      full_name TEXT NOT NULL,
      company_name TEXT,
      customer_type TEXT NOT NULL DEFAULT 'Residential',
      phone TEXT NOT NULL,
      email TEXT,
      whatsapp TEXT,
      service_name TEXT NOT NULL,
      property_type TEXT NOT NULL,
      property_location TEXT NOT NULL,
      estimated_size TEXT,
      preferred_date TEXT,
      service_frequency TEXT NOT NULL DEFAULT 'One-time service',
      additional_requirements TEXT,
      preferred_contact_method TEXT NOT NULL DEFAULT 'Phone',
      is_corporate_contract BOOLEAN NOT NULL DEFAULT FALSE,
      status TEXT NOT NULL DEFAULT 'New Inquiry',
      workflow_stage TEXT NOT NULL DEFAULT 'Pending Receptionist Review',
      routed_to_role TEXT NOT NULL DEFAULT 'receptionist',
      tech_visible BOOLEAN NOT NULL DEFAULT FALSE,
      assigned_team TEXT,
      assessment_date TEXT,
      receptionist_notes TEXT,
      assessment_findings TEXT,
      ceo_price NUMERIC(12,2),
      ceo_currency TEXT NOT NULL DEFAULT 'USD',
      ceo_notes TEXT,
      quotation_number TEXT,
      portal_email TEXT,
      portal_user_created BOOLEAN NOT NULL DEFAULT FALSE,
      client_decision TEXT DEFAULT 'Pending',
      payment_status TEXT NOT NULL DEFAULT 'Unpaid',
      amount_paid NUMERIC(12,2) NOT NULL DEFAULT 0,
      work_progress INTEGER NOT NULL DEFAULT 0,
      scheduled_work_date TEXT,
      last_followup_at TIMESTAMPTZ,
      delivery_summary TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  // Safe idempotent migrations for existing tables
  await sql`ALTER TABLE cloud_service_requests ADD COLUMN IF NOT EXISTS portal_email TEXT`;
  await sql`ALTER TABLE cloud_service_requests ADD COLUMN IF NOT EXISTS portal_user_created BOOLEAN NOT NULL DEFAULT FALSE`;
  await sql`ALTER TABLE cloud_service_requests ADD COLUMN IF NOT EXISTS client_decision TEXT DEFAULT 'Pending'`;
  await sql`ALTER TABLE cloud_service_requests ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'Unpaid'`;
  await sql`ALTER TABLE cloud_service_requests ADD COLUMN IF NOT EXISTS amount_paid NUMERIC(12,2) NOT NULL DEFAULT 0`;
  await sql`ALTER TABLE cloud_service_requests ADD COLUMN IF NOT EXISTS work_progress INTEGER NOT NULL DEFAULT 0`;
  await sql`ALTER TABLE cloud_service_requests ADD COLUMN IF NOT EXISTS scheduled_work_date TEXT`;
  await sql`ALTER TABLE cloud_service_requests ADD COLUMN IF NOT EXISTS last_followup_at TIMESTAMPTZ`;
  await sql`ALTER TABLE cloud_service_requests ADD COLUMN IF NOT EXISTS delivery_summary TEXT`;

  await sql`
    CREATE TABLE IF NOT EXISTS cloud_portal_users (
      id SERIAL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      company_name TEXT,
      phone TEXT,
      whatsapp TEXT,
      address TEXT,
      role_slug TEXT NOT NULL DEFAULT 'customer',
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS cloud_payments (
      id SERIAL PRIMARY KEY,
      receipt_number TEXT NOT NULL UNIQUE,
      request_id INTEGER NOT NULL REFERENCES cloud_service_requests(id) ON DELETE CASCADE,
      customer_email TEXT,
      amount NUMERIC(12,2) NOT NULL,
      currency TEXT NOT NULL DEFAULT 'USD',
      payment_method TEXT NOT NULL DEFAULT 'Bank Transfer',
      payment_date TEXT NOT NULL,
      reference_code TEXT,
      notes TEXT,
      recorded_by TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS cloud_contact_messages (
      id SERIAL PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'New',
      handled_by TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS cloud_job_applications (
      id SERIAL PRIMARY KEY,
      job_title TEXT NOT NULL,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      location TEXT,
      cover_note TEXT,
      cv_file_name TEXT,
      status TEXT NOT NULL DEFAULT 'New',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS cloud_workflow_history (
      id SERIAL PRIMARY KEY,
      request_id INTEGER NOT NULL REFERENCES cloud_service_requests(id) ON DELETE CASCADE,
      actor_name TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      note TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS cloud_quotations (
      id SERIAL PRIMARY KEY,
      quotation_number TEXT NOT NULL UNIQUE,
      service_request_id INTEGER,
      customer_name TEXT NOT NULL,
      customer_company TEXT,
      customer_email TEXT,
      customer_phone TEXT,
      customer_address TEXT,
      service_description TEXT NOT NULL,
      currency TEXT NOT NULL DEFAULT 'USD',
      subtotal NUMERIC(12,2) NOT NULL DEFAULT 0,
      discount_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
      tax_rate NUMERIC(6,2) NOT NULL DEFAULT 0,
      tax_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
      total_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
      payment_terms TEXT,
      service_duration TEXT,
      valid_until TEXT,
      terms_and_conditions TEXT,
      approved_by TEXT,
      status TEXT NOT NULL DEFAULT 'Sent',
      revision_number INTEGER NOT NULL DEFAULT 1,
      items_json TEXT NOT NULL DEFAULT '[]',
      portal_email TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS cloud_comms_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      email_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      email_provider TEXT NOT NULL DEFAULT 'resend',
      resend_api_key TEXT DEFAULT '',
      email_from TEXT DEFAULT 'ECO-GREEN Liberia <onboarding@resend.dev>',
      company_notification_email TEXT DEFAULT 'ecogreenlr@gmail.com',
      sms_enabled BOOLEAN NOT NULL DEFAULT FALSE,
      sms_provider TEXT NOT NULL DEFAULT 'twilio',
      sms_account_sid TEXT DEFAULT '',
      sms_auth_token TEXT DEFAULT '',
      sms_from_number TEXT DEFAULT '',
      sms_webhook_url TEXT DEFAULT '',
      whatsapp_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      whatsapp_business_number TEXT DEFAULT '+231 888 603603',
      whatsapp_phone_number_id TEXT DEFAULT '',
      whatsapp_api_token TEXT DEFAULT '',
      whatsapp_auto_send BOOLEAN NOT NULL DEFAULT FALSE,
      newsletter_auto_subscribe_clients BOOLEAN NOT NULL DEFAULT TRUE,
      newsletter_auto_welcome_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      newsletter_welcome_subject TEXT DEFAULT 'Welcome to the EcoGreen Liberia Sustainability Newsletter',
      newsletter_welcome_body TEXT DEFAULT 'Thank you for connecting with ECO-GREEN Environmental & Waste Solutions Inc. You will receive helpful environmental compliance tips, waste collection schedules, and EcoGreen Monrovia updates.',
      newsletter_cadence TEXT NOT NULL DEFAULT 'Monthly',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    INSERT INTO cloud_comms_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS cloud_newsletter_subscribers (
      id SERIAL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      full_name TEXT,
      source TEXT NOT NULL DEFAULT 'Website',
      is_subscribed BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS cloud_newsletter_campaigns (
      id SERIAL PRIMARY KEY,
      subject TEXT NOT NULL,
      body TEXT NOT NULL,
      recipients_count INTEGER NOT NULL DEFAULT 0,
      sent_by TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Sent',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  schemaReady = true;
}

export async function findCloudPortalUserByEmail(email: string): Promise<CloudPortalUser | null> {
  if (!hasCloudDb()) return null;
  await ensureCloudSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT * FROM cloud_portal_users
    WHERE LOWER(email) = LOWER(${email.trim()})
    LIMIT 1
  `) as unknown as CloudPortalUser[];
  return rows[0] || null;
}

export async function upsertCloudPortalUser(input: {
  email: string;
  passwordHash: string;
  fullName: string;
  companyName?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  address?: string | null;
  resetPassword?: boolean;
}): Promise<{ user: CloudPortalUser; created: boolean } | null> {
  if (!hasCloudDb()) return null;
  await ensureCloudSchema();
  const sql = getSql();
  const normalizedEmail = input.email.trim().toLowerCase();

  const existing = await findCloudPortalUserByEmail(normalizedEmail);
  if (existing) {
    if (input.resetPassword) {
      const updated = (await sql`
        UPDATE cloud_portal_users
        SET password_hash = ${input.passwordHash},
            full_name = COALESCE(${input.fullName || null}, full_name),
            company_name = COALESCE(${input.companyName || null}, company_name),
            phone = COALESCE(${input.phone || null}, phone),
            whatsapp = COALESCE(${input.whatsapp || null}, whatsapp),
            address = COALESCE(${input.address || null}, address),
            updated_at = NOW()
        WHERE id = ${existing.id}
        RETURNING *
      `) as unknown as CloudPortalUser[];
      return { user: updated[0] || existing, created: false };
    }
    return { user: existing, created: false };
  }

  const rows = (await sql`
    INSERT INTO cloud_portal_users (
      email, password_hash, full_name, company_name, phone, whatsapp, address, role_slug, is_active
    ) VALUES (
      ${normalizedEmail}, ${input.passwordHash}, ${input.fullName},
      ${input.companyName || null}, ${input.phone || null},
      ${input.whatsapp || null}, ${input.address || null}, 'customer', TRUE
    )
    RETURNING *
  `) as unknown as CloudPortalUser[];

  return rows[0] ? { user: rows[0], created: true } : null;
}

export async function createCloudServiceRequest(input: {
  referenceNumber: string;
  sourceForm: string;
  fullName: string;
  companyName?: string;
  customerType: string;
  phone: string;
  email?: string;
  whatsapp?: string;
  serviceName: string;
  propertyType: string;
  propertyLocation: string;
  estimatedSize?: string;
  preferredDate?: string;
  serviceFrequency: string;
  additionalRequirements?: string;
  preferredContactMethod: string;
  isCorporateContract: boolean;
}): Promise<CloudServiceRequest | null> {
  if (!hasCloudDb()) return null;
  await ensureCloudSchema();
  const sql = getSql();

  const rows = await sql`
    INSERT INTO cloud_service_requests (
      reference_number, source_form, full_name, company_name, customer_type,
      phone, email, whatsapp, service_name, property_type, property_location,
      estimated_size, preferred_date, service_frequency, additional_requirements,
      preferred_contact_method, is_corporate_contract,
      status, workflow_stage, routed_to_role, tech_visible
    ) VALUES (
      ${input.referenceNumber}, ${input.sourceForm}, ${input.fullName},
      ${input.companyName || null}, ${input.customerType}, ${input.phone},
      ${input.email || null}, ${input.whatsapp || null}, ${input.serviceName},
      ${input.propertyType}, ${input.propertyLocation}, ${input.estimatedSize || null},
      ${input.preferredDate || null}, ${input.serviceFrequency},
      ${input.additionalRequirements || null}, ${input.preferredContactMethod},
      ${input.isCorporateContract},
      'New Inquiry', 'Pending Receptionist Review', 'receptionist', FALSE
    )
    RETURNING *
  `;

  const created = rows[0] as unknown as CloudServiceRequest;
  if (created) {
    await sql`
      INSERT INTO cloud_workflow_history (request_id, actor_name, actor_role, action, note)
      VALUES (
        ${created.id},
        ${input.fullName},
        'Customer',
        ${`Submitted ${input.sourceForm}`},
        ${`${input.serviceName} at ${input.propertyLocation} — automatically routed to Receptionist & Approval Desk`}
      )
    `;
  }
  return created;
}

export async function getCloudServiceRequestById(id: number): Promise<CloudServiceRequest | null> {
  if (!hasCloudDb()) return null;
  await ensureCloudSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT * FROM cloud_service_requests WHERE id = ${id} LIMIT 1
  `) as unknown as CloudServiceRequest[];
  return rows[0] || null;
}

export async function listCloudServiceRequests(filter?: {
  status?: string | null;
  q?: string | null;
  roleSlug?: string;
  email?: string;
}): Promise<CloudServiceRequest[]> {
  if (!hasCloudDb()) return [];
  await ensureCloudSchema();
  const sql = getSql();

  const all = (await sql`
    SELECT * FROM cloud_service_requests
    ORDER BY created_at DESC
    LIMIT 200
  `) as unknown as CloudServiceRequest[];

  return all.filter((r) => {
    if (filter?.roleSlug === "customer" && filter.email) {
      const target = filter.email.trim().toLowerCase();
      const matchesEmail = (r.email || "").trim().toLowerCase() === target;
      const matchesPortalEmail = (r.portal_email || "").trim().toLowerCase() === target;
      if (!matchesEmail && !matchesPortalEmail) return false;
    }
    if (filter?.roleSlug === "technician" || filter?.roleSlug === "field_agent" || filter?.roleSlug === "field_supervisor") {
      const visibleToTech =
        r.tech_visible ||
        r.routed_to_role === "technician" ||
        r.workflow_stage === "Assessment Assigned" ||
        r.workflow_stage === "Approved for Technicians & CEO Pricing" ||
        r.workflow_stage === "Priced & Quotation Sent" ||
        r.workflow_stage === "Quote Accepted" ||
        r.workflow_stage === "Payment Confirmed" ||
        r.workflow_stage === "Work Scheduled" ||
        r.workflow_stage === "In Field Execution" ||
        r.workflow_stage === "Completed";
      if (!visibleToTech) return false;
    }
    if (filter?.status && filter.status !== "All" && r.status !== filter.status) {
      return false;
    }
    if (filter?.q) {
      const needle = filter.q.toLowerCase();
      const hay = `${r.reference_number} ${r.full_name} ${r.company_name || ""} ${r.service_name} ${r.phone} ${r.property_location}`.toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });
}

export async function updateCloudWorkflowRequest(params: {
  id: number;
  actorName: string;
  actorRole: string;
  action:
    | "receptionist_assign_assessment"
    | "receptionist_approve_tech_and_ceo"
    | "receptionist_send_to_ceo"
    | "technician_complete_assessment"
    | "technician_start_job"
    | "technician_complete_job"
    | "ceo_set_price"
    | "client_accept_quote"
    | "client_decline_quote"
    | "schedule_work"
    | "update_work_progress"
    | "send_followup"
    | "update_status";
  assignedTeam?: string;
  assessmentDate?: string;
  scheduledWorkDate?: string;
  receptionistNotes?: string;
  assessmentFindings?: string;
  ceoPrice?: number;
  ceoCurrency?: string;
  ceoNotes?: string;
  quotationNumber?: string;
  portalEmail?: string;
  portalUserCreated?: boolean;
  deliverySummary?: string;
  workProgress?: number;
  followupMessage?: string;
  status?: string;
}): Promise<CloudServiceRequest | null> {
  if (!hasCloudDb()) return null;
  await ensureCloudSchema();
  const sql = getSql();

  let rows: unknown[] = [];
  let historyAction = "";
  let historyNote = "";

  if (params.action === "receptionist_assign_assessment") {
    rows = await sql`
      UPDATE cloud_service_requests
      SET workflow_stage = 'Assessment Assigned',
          routed_to_role = 'technician',
          status = 'Assessment Scheduled',
          tech_visible = TRUE,
          assigned_team = COALESCE(${params.assignedTeam || null}, assigned_team),
          assessment_date = COALESCE(${params.assessmentDate || null}, assessment_date),
          receptionist_notes = COALESCE(${params.receptionistNotes || null}, receptionist_notes),
          updated_at = NOW()
      WHERE id = ${params.id}
      RETURNING *
    `;
    historyAction = "Assigned Field Assessment Team";
    historyNote = `Assigned to ${params.assignedTeam || "Field Assessment Team"}${params.assessmentDate ? ` for ${params.assessmentDate}` : ""}. ${params.receptionistNotes || ""}`.trim();
  } else if (params.action === "receptionist_approve_tech_and_ceo") {
    rows = await sql`
      UPDATE cloud_service_requests
      SET workflow_stage = 'Approved for Technicians & CEO Pricing',
          routed_to_role = 'ceo',
          status = 'Contacted',
          tech_visible = TRUE,
          assigned_team = COALESCE(${params.assignedTeam || null}, assigned_team),
          receptionist_notes = COALESCE(${params.receptionistNotes || null}, receptionist_notes),
          updated_at = NOW()
      WHERE id = ${params.id}
      RETURNING *
    `;
    historyAction = "Approved for Technicians & Sent to CEO for Pricing";
    historyNote = params.receptionistNotes || "Receptionist approved request for Technician visibility and CEO pricing.";
  } else if (params.action === "receptionist_send_to_ceo") {
    rows = await sql`
      UPDATE cloud_service_requests
      SET workflow_stage = 'Pending CEO Pricing',
          routed_to_role = 'ceo',
          status = 'Contacted',
          receptionist_notes = COALESCE(${params.receptionistNotes || null}, receptionist_notes),
          updated_at = NOW()
      WHERE id = ${params.id}
      RETURNING *
    `;
    historyAction = "Forwarded to CEO for Pricing";
    historyNote = params.receptionistNotes || "Receptionist routed request directly to CEO for pricing.";
  } else if (params.action === "technician_complete_assessment") {
    rows = await sql`
      UPDATE cloud_service_requests
      SET workflow_stage = 'Pending CEO Pricing',
          routed_to_role = 'ceo',
          status = 'Assessment Completed',
          tech_visible = TRUE,
          assessment_findings = COALESCE(${params.assessmentFindings || null}, assessment_findings),
          updated_at = NOW()
      WHERE id = ${params.id}
      RETURNING *
    `;
    historyAction = "Site Assessment Completed → Sent for Quote Approval";
    historyNote = params.assessmentFindings || "Field team completed on-site assessment and forwarded findings for pricing.";
  } else if (params.action === "ceo_set_price") {
    rows = await sql`
      UPDATE cloud_service_requests
      SET workflow_stage = 'Priced & Quotation Sent',
          routed_to_role = 'technician',
          status = 'Quotation Sent',
          tech_visible = TRUE,
          ceo_price = ${params.ceoPrice ?? null},
          ceo_currency = ${params.ceoCurrency || "USD"},
          ceo_notes = COALESCE(${params.ceoNotes || null}, ceo_notes),
          quotation_number = COALESCE(${params.quotationNumber || null}, quotation_number),
          portal_email = COALESCE(${params.portalEmail || null}, portal_email),
          portal_user_created = COALESCE(${params.portalUserCreated ?? null}, portal_user_created),
          client_decision = 'Pending',
          delivery_summary = COALESCE(${params.deliverySummary || null}, delivery_summary),
          updated_at = NOW()
      WHERE id = ${params.id}
      RETURNING *
    `;
    historyAction = `Quote Approved & Sent (${params.ceoCurrency || "USD"} ${params.ceoPrice ?? 0})`;
    historyNote = `${params.quotationNumber ? `Quotation ${params.quotationNumber}. ` : ""}${params.deliverySummary ? `${params.deliverySummary}. ` : ""}${params.ceoNotes || ""}`.trim();
  } else if (params.action === "client_accept_quote") {
    rows = await sql`
      UPDATE cloud_service_requests
      SET workflow_stage = 'Quote Accepted',
          status = 'Accepted',
          client_decision = 'Accepted',
          tech_visible = TRUE,
          updated_at = NOW()
      WHERE id = ${params.id}
      RETURNING *
    `;
    historyAction = "Client Accepted Official Quotation";
    historyNote = "Client accepted the quotation in the Client Portal — ready for payment & scheduling.";
  } else if (params.action === "client_decline_quote") {
    rows = await sql`
      UPDATE cloud_service_requests
      SET workflow_stage = 'Quote Declined',
          status = 'Rejected',
          client_decision = 'Declined',
          updated_at = NOW()
      WHERE id = ${params.id}
      RETURNING *
    `;
    historyAction = "Client Declined Quotation";
    historyNote = params.receptionistNotes || "Client declined the quotation in the Client Portal.";
  } else if (params.action === "schedule_work") {
    rows = await sql`
      UPDATE cloud_service_requests
      SET workflow_stage = 'Work Scheduled',
          routed_to_role = 'technician',
          status = 'Service Scheduled',
          tech_visible = TRUE,
          assigned_team = COALESCE(${params.assignedTeam || null}, assigned_team),
          scheduled_work_date = COALESCE(${params.scheduledWorkDate || null}, scheduled_work_date),
          work_progress = GREATEST(work_progress, 15),
          updated_at = NOW()
      WHERE id = ${params.id}
      RETURNING *
    `;
    historyAction = "Work Scheduled for Field Execution";
    historyNote = `Team: ${params.assignedTeam || "Assigned Crew"}${params.scheduledWorkDate ? ` • Scheduled Date: ${params.scheduledWorkDate}` : ""}. ${params.receptionistNotes || ""}`.trim();
  } else if (params.action === "technician_start_job") {
    rows = await sql`
      UPDATE cloud_service_requests
      SET workflow_stage = 'In Field Execution',
          routed_to_role = 'technician',
          status = 'In Progress',
          tech_visible = TRUE,
          work_progress = GREATEST(work_progress, 40),
          assessment_findings = COALESCE(${params.assessmentFindings || null}, assessment_findings),
          updated_at = NOW()
      WHERE id = ${params.id}
      RETURNING *
    `;
    historyAction = "Field Execution Started";
    historyNote = params.assessmentFindings || "Technician/field team began service delivery on site.";
  } else if (params.action === "update_work_progress") {
    const clamped = Math.max(0, Math.min(100, Math.round(Number(params.workProgress ?? 50))));
    const isComplete = clamped >= 100;
    rows = await sql`
      UPDATE cloud_service_requests
      SET work_progress = ${clamped},
          workflow_stage = ${isComplete ? "Completed" : "In Field Execution"},
          status = ${isComplete ? "Completed" : "In Progress"},
          assessment_findings = COALESCE(${params.assessmentFindings || null}, assessment_findings),
          updated_at = NOW()
      WHERE id = ${params.id}
      RETURNING *
    `;
    historyAction = `Work Progress Updated (${clamped}%)`;
    historyNote = params.assessmentFindings || `Field work reached ${clamped}% completion.`;
  } else if (params.action === "technician_complete_job") {
    rows = await sql`
      UPDATE cloud_service_requests
      SET workflow_stage = 'Completed',
          routed_to_role = 'completed',
          status = 'Completed',
          work_progress = 100,
          assessment_findings = COALESCE(${params.assessmentFindings || null}, assessment_findings),
          updated_at = NOW()
      WHERE id = ${params.id}
      RETURNING *
    `;
    historyAction = "Work Completed & Verified";
    historyNote = params.assessmentFindings || "Service completed by EcoGreen field team.";
  } else if (params.action === "send_followup") {
    rows = await sql`
      UPDATE cloud_service_requests
      SET last_followup_at = NOW(),
          updated_at = NOW()
      WHERE id = ${params.id}
      RETURNING *
    `;
    historyAction = "Stage Follow-Up Sent to Client";
    historyNote = params.followupMessage || "Follow-up update dispatched to client.";
  } else if (params.action === "update_status" && params.status) {
    rows = await sql`
      UPDATE cloud_service_requests
      SET status = ${params.status},
          updated_at = NOW()
      WHERE id = ${params.id}
      RETURNING *
    `;
    historyAction = `Status Updated to ${params.status}`;
    historyNote = params.receptionistNotes || "";
  }

  const updated = rows[0] as unknown as CloudServiceRequest | undefined;
  if (updated && historyAction) {
    await sql`
      INSERT INTO cloud_workflow_history (request_id, actor_name, actor_role, action, note)
      VALUES (${updated.id}, ${params.actorName}, ${params.actorRole}, ${historyAction}, ${historyNote || null})
    `;
  }
  return updated || null;
}

export async function recordCloudPayment(params: {
  requestId: number;
  amount: number;
  currency: string;
  paymentMethod: string;
  paymentDate: string;
  referenceCode?: string;
  notes?: string;
  actorName: string;
  actorRole: string;
}): Promise<{ payment: CloudPayment; request: CloudServiceRequest } | null> {
  if (!hasCloudDb()) return null;
  await ensureCloudSchema();
  const sql = getSql();

  const existingReq = await getCloudServiceRequestById(params.requestId);
  if (!existingReq) return null;

  const year = new Date().getFullYear();
  const countRows = (await sql`SELECT COUNT(*)::int as c FROM cloud_payments`) as unknown as { c: number }[];
  const seq = String((countRows[0]?.c || 0) + 1).padStart(4, "0");
  const receiptNumber = `PAY-${year}-${seq}-${Date.now().toString().slice(-3)}`;

  const payRows = (await sql`
    INSERT INTO cloud_payments (
      receipt_number, request_id, customer_email, amount, currency,
      payment_method, payment_date, reference_code, notes, recorded_by
    ) VALUES (
      ${receiptNumber}, ${params.requestId}, ${existingReq.portal_email || existingReq.email || null},
      ${params.amount}, ${params.currency}, ${params.paymentMethod},
      ${params.paymentDate}, ${params.referenceCode || null}, ${params.notes || null}, ${params.actorName}
    )
    RETURNING *
  `) as unknown as CloudPayment[];

  const sumRows = (await sql`
    SELECT COALESCE(SUM(amount), 0)::numeric as total FROM cloud_payments WHERE request_id = ${params.requestId}
  `) as unknown as { total: string | number }[];
  const totalPaid = Number(sumRows[0]?.total || 0);
  const quotedPrice = Number(existingReq.ceo_price || 0);
  const paymentStatus =
    quotedPrice > 0 && totalPaid >= quotedPrice
      ? "Paid"
      : totalPaid > 0
        ? "Partial"
        : "Unpaid";

  const advanceToPaymentStage =
    existingReq.workflow_stage === "Priced & Quotation Sent" ||
    existingReq.workflow_stage === "Quote Accepted" ||
    existingReq.workflow_stage === "Pending CEO Pricing" ||
    existingReq.workflow_stage === "Pending Receptionist Review";

  const nextStage = advanceToPaymentStage ? "Payment Confirmed" : existingReq.workflow_stage;
  const nextStatus = advanceToPaymentStage ? "Payment Confirmed" : existingReq.status;

  const reqRows = (await sql`
    UPDATE cloud_service_requests
    SET amount_paid = ${totalPaid},
        payment_status = ${paymentStatus},
        workflow_stage = ${nextStage},
        status = ${nextStatus},
        tech_visible = TRUE,
        updated_at = NOW()
    WHERE id = ${params.requestId}
    RETURNING *
  `) as unknown as CloudServiceRequest[];

  const updatedReq = reqRows[0];
  await sql`
    INSERT INTO cloud_workflow_history (request_id, actor_name, actor_role, action, note)
    VALUES (
      ${params.requestId},
      ${params.actorName},
      ${params.actorRole},
      ${`Payment Recorded (${receiptNumber}) — ${params.currency} ${params.amount.toFixed(2)}`},
      ${`Method: ${params.paymentMethod}${params.referenceCode ? ` • Ref: ${params.referenceCode}` : ""} • Status: ${paymentStatus}. ${params.notes || ""}`.trim()}
    )
  `;

  return payRows[0] && updatedReq ? { payment: payRows[0], request: updatedReq } : null;
}

export async function deleteCloudPayment(params: {
  paymentId: number;
  actorName: string;
  actorRole: string;
}): Promise<{ deletedPayment: CloudPayment; request: CloudServiceRequest } | null> {
  if (!hasCloudDb()) return null;
  await ensureCloudSchema();
  const sql = getSql();

  const existingPayRows = (await sql`
    SELECT * FROM cloud_payments WHERE id = ${params.paymentId} LIMIT 1
  `) as unknown as CloudPayment[];
  const targetPayment = existingPayRows[0];
  if (!targetPayment) return null;

  await sql`DELETE FROM cloud_payments WHERE id = ${params.paymentId}`;

  const existingReq = await getCloudServiceRequestById(targetPayment.request_id);
  if (!existingReq) return null;

  const sumRows = (await sql`
    SELECT COALESCE(SUM(amount), 0)::numeric as total FROM cloud_payments WHERE request_id = ${targetPayment.request_id}
  `) as unknown as { total: string | number }[];
  const totalPaid = Number(sumRows[0]?.total || 0);
  const quotedPrice = Number(existingReq.ceo_price || 0);
  const paymentStatus =
    quotedPrice > 0 && totalPaid >= quotedPrice
      ? "Paid"
      : totalPaid > 0
        ? "Partial"
        : "Unpaid";

  let nextStage = existingReq.workflow_stage;
  let nextStatus = existingReq.status;
  if (totalPaid === 0 && existingReq.workflow_stage === "Payment Confirmed") {
    nextStage = existingReq.client_decision === "Accepted" ? "Quote Accepted" : "Priced & Quotation Sent";
    nextStatus = existingReq.client_decision === "Accepted" ? "Accepted" : "Quotation Sent";
  }

  const reqRows = (await sql`
    UPDATE cloud_service_requests
    SET amount_paid = ${totalPaid},
        payment_status = ${paymentStatus},
        workflow_stage = ${nextStage},
        status = ${nextStatus},
        updated_at = NOW()
    WHERE id = ${targetPayment.request_id}
    RETURNING *
  `) as unknown as CloudServiceRequest[];

  const updatedReq = reqRows[0];
  await sql`
    INSERT INTO cloud_workflow_history (request_id, actor_name, actor_role, action, note)
    VALUES (
      ${targetPayment.request_id},
      ${params.actorName},
      ${params.actorRole},
      ${`Payment Deleted (${targetPayment.receipt_number}) — ${targetPayment.currency} ${Number(targetPayment.amount).toFixed(2)}`},
      ${`Recalculated Total Paid: ${existingReq.ceo_currency} ${totalPaid.toFixed(2)} • Status: ${paymentStatus}`}
    )
  `;

  return updatedReq ? { deletedPayment: targetPayment, request: updatedReq } : null;
}

export async function listCloudPayments(filter?: { requestId?: number; email?: string }): Promise<CloudPayment[]> {
  if (!hasCloudDb()) return [];
  await ensureCloudSchema();
  const sql = getSql();
  if (filter?.requestId) {
    return (await sql`
      SELECT * FROM cloud_payments WHERE request_id = ${filter.requestId} ORDER BY created_at DESC
    `) as unknown as CloudPayment[];
  }
  if (filter?.email) {
    return (await sql`
      SELECT p.* FROM cloud_payments p
      JOIN cloud_service_requests r ON r.id = p.request_id
      WHERE LOWER(COALESCE(p.customer_email, '')) = LOWER(${filter.email.trim()})
         OR LOWER(COALESCE(r.email, '')) = LOWER(${filter.email.trim()})
         OR LOWER(COALESCE(r.portal_email, '')) = LOWER(${filter.email.trim()})
      ORDER BY p.created_at DESC
    `) as unknown as CloudPayment[];
  }
  return (await sql`
    SELECT * FROM cloud_payments ORDER BY created_at DESC LIMIT 200
  `) as unknown as CloudPayment[];
}

export async function listCloudWorkflowHistory(requestId?: number): Promise<CloudWorkflowEvent[]> {
  if (!hasCloudDb()) return [];
  await ensureCloudSchema();
  const sql = getSql();
  if (requestId) {
    return (await sql`
      SELECT * FROM cloud_workflow_history
      WHERE request_id = ${requestId}
      ORDER BY created_at DESC
    `) as unknown as CloudWorkflowEvent[];
  }
  return (await sql`
    SELECT * FROM cloud_workflow_history
    ORDER BY created_at DESC
    LIMIT 150
  `) as unknown as CloudWorkflowEvent[];
}

export async function listCloudWorkflowHistoryForRequests(requestIds: number[]): Promise<CloudWorkflowEvent[]> {
  if (!hasCloudDb() || requestIds.length === 0) return [];
  await ensureCloudSchema();
  const sql = getSql();
  const all = (await sql`
    SELECT * FROM cloud_workflow_history
    ORDER BY created_at DESC
    LIMIT 200
  `) as unknown as CloudWorkflowEvent[];
  const idSet = new Set(requestIds);
  return all.filter((e) => idSet.has(e.request_id));
}

export async function createCloudContactMessage(input: {
  fullName: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}): Promise<CloudContactMessage | null> {
  if (!hasCloudDb()) return null;
  await ensureCloudSchema();
  const sql = getSql();
  const rows = await sql`
    INSERT INTO cloud_contact_messages (full_name, email, phone, subject, message)
    VALUES (${input.fullName}, ${input.email}, ${input.phone || null}, ${input.subject}, ${input.message})
    RETURNING *
  `;
  return (rows[0] as unknown as CloudContactMessage) || null;
}

export async function listCloudContactMessages(): Promise<CloudContactMessage[]> {
  if (!hasCloudDb()) return [];
  await ensureCloudSchema();
  const sql = getSql();
  return (await sql`
    SELECT * FROM cloud_contact_messages
    ORDER BY created_at DESC
    LIMIT 100
  `) as unknown as CloudContactMessage[];
}

export async function updateCloudContactMessageStatus(id: number, status: string, handledBy: string) {
  if (!hasCloudDb()) return;
  await ensureCloudSchema();
  const sql = getSql();
  await sql`
    UPDATE cloud_contact_messages
    SET status = ${status}, handled_by = ${handledBy}
    WHERE id = ${id}
  `;
}

export async function createCloudJobApplication(input: {
  jobTitle: string;
  fullName: string;
  email: string;
  phone: string;
  location?: string;
  coverNote?: string;
  cvFileName?: string;
}): Promise<CloudJobApplication | null> {
  if (!hasCloudDb()) return null;
  await ensureCloudSchema();
  const sql = getSql();
  const rows = await sql`
    INSERT INTO cloud_job_applications (job_title, full_name, email, phone, location, cover_note, cv_file_name)
    VALUES (${input.jobTitle}, ${input.fullName}, ${input.email}, ${input.phone}, ${input.location || null}, ${input.coverNote || null}, ${input.cvFileName || null})
    RETURNING *
  `;
  return (rows[0] as unknown as CloudJobApplication) || null;
}

export async function listCloudJobApplications(): Promise<CloudJobApplication[]> {
  if (!hasCloudDb()) return [];
  await ensureCloudSchema();
  const sql = getSql();
  return (await sql`
    SELECT * FROM cloud_job_applications
    ORDER BY created_at DESC
    LIMIT 100
  `) as unknown as CloudJobApplication[];
}

export async function updateCloudJobApplicationStatus(id: number, status: string) {
  if (!hasCloudDb()) return;
  await ensureCloudSchema();
  const sql = getSql();
  await sql`
    UPDATE cloud_job_applications
    SET status = ${status}
    WHERE id = ${id}
  `;
}

function hydrateQuotation(row: CloudQuotation): CloudQuotation {
  let parsedItems: CloudQuotationItem[] = [];
  try {
    parsedItems = JSON.parse(row.items_json || "[]");
  } catch {
    parsedItems = [];
  }
  return {
    ...row,
    subtotal: Number(row.subtotal || 0),
    discount_amount: Number(row.discount_amount || 0),
    tax_rate: Number(row.tax_rate || 0),
    tax_amount: Number(row.tax_amount || 0),
    total_amount: Number(row.total_amount || 0),
    items: parsedItems,
  };
}

export async function createCloudQuotation(input: {
  quotationNumber: string;
  serviceRequestId?: number | null;
  customerName: string;
  customerCompany?: string | null;
  customerEmail?: string | null;
  customerPhone?: string | null;
  customerAddress?: string | null;
  serviceDescription: string;
  currency: string;
  subtotal: number;
  discountAmount: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  paymentTerms?: string | null;
  serviceDuration?: string | null;
  validUntil?: string | null;
  termsAndConditions?: string | null;
  approvedBy?: string | null;
  status: string;
  items: CloudQuotationItem[];
  portalEmail?: string | null;
}): Promise<CloudQuotation | null> {
  if (!hasCloudDb()) return null;
  await ensureCloudSchema();
  const sql = getSql();
  const rows = (await sql`
    INSERT INTO cloud_quotations (
      quotation_number, service_request_id, customer_name, customer_company,
      customer_email, customer_phone, customer_address, service_description,
      currency, subtotal, discount_amount, tax_rate, tax_amount, total_amount,
      payment_terms, service_duration, valid_until, terms_and_conditions,
      approved_by, status, revision_number, items_json, portal_email
    ) VALUES (
      ${input.quotationNumber}, ${input.serviceRequestId || null}, ${input.customerName},
      ${input.customerCompany || null}, ${input.customerEmail || null},
      ${input.customerPhone || null}, ${input.customerAddress || null},
      ${input.serviceDescription}, ${input.currency}, ${input.subtotal},
      ${input.discountAmount}, ${input.taxRate}, ${input.taxAmount}, ${input.totalAmount},
      ${input.paymentTerms || null}, ${input.serviceDuration || null},
      ${input.validUntil || null}, ${input.termsAndConditions || null},
      ${input.approvedBy || null}, ${input.status}, 1,
      ${JSON.stringify(input.items)}, ${input.portalEmail || null}
    )
    RETURNING *
  `) as unknown as CloudQuotation[];

  return rows[0] ? hydrateQuotation(rows[0]) : null;
}

export async function listCloudQuotations(filter?: {
  roleSlug?: string;
  email?: string;
}): Promise<CloudQuotation[]> {
  if (!hasCloudDb()) return [];
  await ensureCloudSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT * FROM cloud_quotations
    ORDER BY created_at DESC
    LIMIT 200
  `) as unknown as CloudQuotation[];

  return rows
    .filter((q) => {
      if (filter?.roleSlug === "customer" && filter.email) {
        if (q.status === "Draft") return false;
        const target = filter.email.trim().toLowerCase();
        const matchesCustomerEmail = (q.customer_email || "").trim().toLowerCase() === target;
        const matchesPortalEmail = (q.portal_email || "").trim().toLowerCase() === target;
        return matchesCustomerEmail || matchesPortalEmail;
      }
      return true;
    })
    .map(hydrateQuotation);
}

export async function getCloudQuotationById(id: number): Promise<CloudQuotation | null> {
  if (!hasCloudDb()) return null;
  await ensureCloudSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT * FROM cloud_quotations WHERE id = ${id} LIMIT 1
  `) as unknown as CloudQuotation[];
  return rows[0] ? hydrateQuotation(rows[0]) : null;
}

export async function updateCloudQuotationStatus(id: number, status: string): Promise<CloudQuotation | null> {
  if (!hasCloudDb()) return null;
  await ensureCloudSchema();
  const sql = getSql();
  const rows = (await sql`
    UPDATE cloud_quotations
    SET status = ${status},
        revision_number = revision_number + 1,
        updated_at = NOW()
    WHERE id = ${id}
    RETURNING *
  `) as unknown as CloudQuotation[];
  return rows[0] ? hydrateQuotation(rows[0]) : null;
}

export async function getCloudCommsSettings(): Promise<CloudCommsSettings | null> {
  if (!hasCloudDb()) return null;
  await ensureCloudSchema();
  const sql = getSql();
  const rows = (await sql`SELECT * FROM cloud_comms_settings WHERE id = 1 LIMIT 1`) as unknown as CloudCommsSettings[];
  return rows[0] || null;
}

export async function saveCloudCommsSettings(input: Partial<CloudCommsSettings>): Promise<CloudCommsSettings | null> {
  if (!hasCloudDb()) return null;
  await ensureCloudSchema();
  const sql = getSql();
  const cur = await getCloudCommsSettings();
  const merged = {
    email_enabled: input.email_enabled ?? cur?.email_enabled ?? true,
    email_provider: input.email_provider ?? cur?.email_provider ?? "resend",
    resend_api_key: input.resend_api_key !== undefined ? input.resend_api_key : cur?.resend_api_key ?? "",
    email_from: input.email_from ?? cur?.email_from ?? "ECO-GREEN Liberia <onboarding@resend.dev>",
    company_notification_email: input.company_notification_email ?? cur?.company_notification_email ?? "ecogreenlr@gmail.com",
    sms_enabled: input.sms_enabled ?? cur?.sms_enabled ?? false,
    sms_provider: input.sms_provider ?? cur?.sms_provider ?? "twilio",
    sms_account_sid: input.sms_account_sid !== undefined ? input.sms_account_sid : cur?.sms_account_sid ?? "",
    sms_auth_token: input.sms_auth_token !== undefined ? input.sms_auth_token : cur?.sms_auth_token ?? "",
    sms_from_number: input.sms_from_number ?? cur?.sms_from_number ?? "",
    sms_webhook_url: input.sms_webhook_url ?? cur?.sms_webhook_url ?? "",
    whatsapp_enabled: input.whatsapp_enabled ?? cur?.whatsapp_enabled ?? true,
    whatsapp_business_number: input.whatsapp_business_number ?? cur?.whatsapp_business_number ?? "+231 888 603603",
    whatsapp_phone_number_id: input.whatsapp_phone_number_id ?? cur?.whatsapp_phone_number_id ?? "",
    whatsapp_api_token: input.whatsapp_api_token !== undefined ? input.whatsapp_api_token : cur?.whatsapp_api_token ?? "",
    whatsapp_auto_send: input.whatsapp_auto_send ?? cur?.whatsapp_auto_send ?? false,
    newsletter_auto_subscribe_clients: input.newsletter_auto_subscribe_clients ?? cur?.newsletter_auto_subscribe_clients ?? true,
    newsletter_auto_welcome_enabled: input.newsletter_auto_welcome_enabled ?? cur?.newsletter_auto_welcome_enabled ?? true,
    newsletter_welcome_subject: input.newsletter_welcome_subject ?? cur?.newsletter_welcome_subject ?? "Welcome to the EcoGreen Liberia Sustainability Newsletter",
    newsletter_welcome_body: input.newsletter_welcome_body ?? cur?.newsletter_welcome_body ?? "",
    newsletter_cadence: input.newsletter_cadence ?? cur?.newsletter_cadence ?? "Monthly",
  };

  const rows = (await sql`
    UPDATE cloud_comms_settings
    SET email_enabled = ${merged.email_enabled},
        email_provider = ${merged.email_provider},
        resend_api_key = ${merged.resend_api_key},
        email_from = ${merged.email_from},
        company_notification_email = ${merged.company_notification_email},
        sms_enabled = ${merged.sms_enabled},
        sms_provider = ${merged.sms_provider},
        sms_account_sid = ${merged.sms_account_sid},
        sms_auth_token = ${merged.sms_auth_token},
        sms_from_number = ${merged.sms_from_number},
        sms_webhook_url = ${merged.sms_webhook_url},
        whatsapp_enabled = ${merged.whatsapp_enabled},
        whatsapp_business_number = ${merged.whatsapp_business_number},
        whatsapp_phone_number_id = ${merged.whatsapp_phone_number_id},
        whatsapp_api_token = ${merged.whatsapp_api_token},
        whatsapp_auto_send = ${merged.whatsapp_auto_send},
        newsletter_auto_subscribe_clients = ${merged.newsletter_auto_subscribe_clients},
        newsletter_auto_welcome_enabled = ${merged.newsletter_auto_welcome_enabled},
        newsletter_welcome_subject = ${merged.newsletter_welcome_subject},
        newsletter_welcome_body = ${merged.newsletter_welcome_body},
        newsletter_cadence = ${merged.newsletter_cadence},
        updated_at = NOW()
    WHERE id = 1
    RETURNING *
  `) as unknown as CloudCommsSettings[];
  return rows[0] || null;
}

export async function upsertCloudNewsletterSubscriber(input: {
  email: string;
  fullName?: string | null;
  source?: string;
}): Promise<{ subscriber: CloudNewsletterSubscriber; isNew: boolean } | null> {
  if (!hasCloudDb()) return null;
  const email = input.email.trim().toLowerCase();
  if (!email || !email.includes("@") || email.endsWith("@portal.ecogreenliberia.com")) return null;
  await ensureCloudSchema();
  const sql = getSql();
  const existing = (await sql`
    SELECT * FROM cloud_newsletter_subscribers WHERE LOWER(email) = LOWER(${email}) LIMIT 1
  `) as unknown as CloudNewsletterSubscriber[];

  if (existing[0]) {
    const updated = (await sql`
      UPDATE cloud_newsletter_subscribers
      SET full_name = COALESCE(${input.fullName || null}, full_name),
          is_subscribed = TRUE
      WHERE id = ${existing[0].id}
      RETURNING *
    `) as unknown as CloudNewsletterSubscriber[];
    return { subscriber: updated[0] || existing[0], isNew: false };
  }

  const rows = (await sql`
    INSERT INTO cloud_newsletter_subscribers (email, full_name, source, is_subscribed)
    VALUES (${email}, ${input.fullName || null}, ${input.source || "Website"}, TRUE)
    RETURNING *
  `) as unknown as CloudNewsletterSubscriber[];
  return rows[0] ? { subscriber: rows[0], isNew: true } : null;
}

export async function listCloudNewsletterSubscribers(): Promise<CloudNewsletterSubscriber[]> {
  if (!hasCloudDb()) return [];
  await ensureCloudSchema();
  const sql = getSql();
  return (await sql`
    SELECT * FROM cloud_newsletter_subscribers ORDER BY created_at DESC LIMIT 500
  `) as unknown as CloudNewsletterSubscriber[];
}

export async function unsubscribeCloudNewsletterByEmail(email: string) {
  if (!hasCloudDb()) return;
  await ensureCloudSchema();
  const sql = getSql();
  await sql`
    UPDATE cloud_newsletter_subscribers SET is_subscribed = FALSE WHERE LOWER(email) = LOWER(${email.trim()})
  `;
}

export async function deleteCloudNewsletterSubscriber(id: number) {
  if (!hasCloudDb()) return;
  await ensureCloudSchema();
  const sql = getSql();
  await sql`DELETE FROM cloud_newsletter_subscribers WHERE id = ${id}`;
}

export async function recordCloudNewsletterCampaign(input: {
  subject: string;
  body: string;
  recipientsCount: number;
  sentBy: string;
  status: string;
}): Promise<CloudNewsletterCampaign | null> {
  if (!hasCloudDb()) return null;
  await ensureCloudSchema();
  const sql = getSql();
  const rows = (await sql`
    INSERT INTO cloud_newsletter_campaigns (subject, body, recipients_count, sent_by, status)
    VALUES (${input.subject}, ${input.body}, ${input.recipientsCount}, ${input.sentBy}, ${input.status})
    RETURNING *
  `) as unknown as CloudNewsletterCampaign[];
  return rows[0] || null;
}

export async function listCloudNewsletterCampaigns(): Promise<CloudNewsletterCampaign[]> {
  if (!hasCloudDb()) return [];
  await ensureCloudSchema();
  const sql = getSql();
  return (await sql`
    SELECT * FROM cloud_newsletter_campaigns ORDER BY created_at DESC LIMIT 50
  `) as unknown as CloudNewsletterCampaign[];
}
