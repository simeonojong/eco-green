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
  created_at: string;
  updated_at: string;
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
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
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

  schemaReady = true;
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
        ${`${input.serviceName} at ${input.propertyLocation} — automatically routed to Receptionist`}
      )
    `;
  }
  return created;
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
      if ((r.email || "").toLowerCase() !== filter.email.toLowerCase()) return false;
    }
    if (filter?.roleSlug === "technician") {
      const visibleToTech =
        r.tech_visible ||
        r.routed_to_role === "technician" ||
        r.workflow_stage === "Assessment Assigned" ||
        r.workflow_stage === "Approved for Technicians & CEO Pricing" ||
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
    | "update_status";
  assignedTeam?: string;
  assessmentDate?: string;
  receptionistNotes?: string;
  assessmentFindings?: string;
  ceoPrice?: number;
  ceoCurrency?: string;
  ceoNotes?: string;
  quotationNumber?: string;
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
    historyAction = "Site Assessment Completed → Sent to CEO";
    historyNote = params.assessmentFindings || "Field team completed on-site assessment and forwarded findings for CEO pricing.";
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
          updated_at = NOW()
      WHERE id = ${params.id}
      RETURNING *
    `;
    historyAction = `CEO Approved Price (${params.ceoCurrency || "USD"} ${params.ceoPrice ?? 0})`;
    historyNote = `${params.quotationNumber ? `Quotation ${params.quotationNumber}. ` : ""}${params.ceoNotes || ""}`.trim();
  } else if (params.action === "technician_start_job") {
    rows = await sql`
      UPDATE cloud_service_requests
      SET workflow_stage = 'In Field Execution',
          routed_to_role = 'technician',
          status = 'Service Scheduled',
          updated_at = NOW()
      WHERE id = ${params.id}
      RETURNING *
    `;
    historyAction = "Field Execution Started";
    historyNote = params.assessmentFindings || "Technician/field team began service delivery.";
  } else if (params.action === "technician_complete_job") {
    rows = await sql`
      UPDATE cloud_service_requests
      SET workflow_stage = 'Completed',
          routed_to_role = 'completed',
          status = 'Completed',
          assessment_findings = COALESCE(${params.assessmentFindings || null}, assessment_findings),
          updated_at = NOW()
      WHERE id = ${params.id}
      RETURNING *
    `;
    historyAction = "Job Marked Completed";
    historyNote = params.assessmentFindings || "Service completed by EcoGreen field team.";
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
    LIMIT 100
  `) as unknown as CloudWorkflowEvent[];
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
