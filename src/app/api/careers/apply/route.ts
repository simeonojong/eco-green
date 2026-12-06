import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser, hasPermission, logAudit } from "@/lib/auth";
import { dispatchNotification, checkRateLimit } from "@/lib/notifications";
import {
  hasCloudDb,
  createCloudJobApplication,
  listCloudJobApplications,
  updateCloudJobApplicationStatus,
} from "@/lib/neon-workflow";

const appSchema = z.object({
  jobListingId: z.coerce.number().optional().nullable(),
  positionTitle: z.string().min(2).max(150),
  fullName: z.string().min(2).max(120),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().min(6).max(40),
  residentialLocation: z.string().min(2).max(150),
  workExperience: z.string().min(5).max(3000),
  availability: z.string().min(2).max(120),
  websiteHoneypot: z.string().optional().default(""),
});

export async function GET() {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "careers.manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (hasCloudDb()) {
    const applications = await listCloudJobApplications();
    return NextResponse.json({ applications });
  }
  const db = getDb();
  const applications = db.prepare("SELECT * FROM job_applications ORDER BY created_at DESC").all();
  return NextResponse.json({ applications });
}

export async function POST(req: NextRequest) {
  try {
    ensureSeeded();
    const ip = req.headers.get("x-forwarded-for") || "local";
    if (!checkRateLimit(`career:${ip}`, 8, 60_000)) {
      return NextResponse.json({ error: "Too many applications submitted. Please wait." }, { status: 429 });
    }

    const contentType = req.headers.get("content-type") || "";
    let payload: Record<string, unknown> = {};
    let cvFile: File | null = null;
    let docFile: File | null = null;

    if (contentType.includes("multipart/form-data")) {
      const fd = await req.formData();
      for (const [k, v] of fd.entries()) {
        if (k === "cvFile" && v instanceof File && v.size > 0) cvFile = v;
        else if (k === "supportingDoc" && v instanceof File && v.size > 0) docFile = v;
        else if (typeof v === "string") payload[k] = v;
      }
    } else {
      payload = await req.json();
    }

    const parsed = appSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please complete all required application fields." }, { status: 400 });
    }
    if (parsed.data.websiteHoneypot) return NextResponse.json({ ok: true }, { status: 201 });

    const uploadDir = process.env.VERCEL
      ? "/tmp/ecogreen-uploads/careers"
      : path.resolve(process.cwd(), "data", "uploads", "careers");
    let cvPath: string | null = null;
    let docPath: string | null = null;

    if (cvFile && cvFile.size <= 5 * 1024 * 1024) {
      fs.mkdirSync(uploadDir, { recursive: true });
      const safe = `cv-${Date.now()}-${cvFile.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      cvPath = path.join(uploadDir, safe);
      fs.writeFileSync(cvPath, Buffer.from(await cvFile.arrayBuffer()));
    }
    if (docFile && docFile.size <= 5 * 1024 * 1024) {
      fs.mkdirSync(uploadDir, { recursive: true });
      const safe = `doc-${Date.now()}-${docFile.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      docPath = path.join(uploadDir, safe);
      fs.writeFileSync(docPath, Buffer.from(await docFile.arrayBuffer()));
    }

    const db = getDb();
    const d = parsed.data;
    const res = db
      .prepare(
        `INSERT INTO job_applications (
          job_listing_id, position_title, full_name, email, phone,
          residential_location, work_experience, availability, cv_file_path, supporting_doc_path
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        d.jobListingId || null,
        d.positionTitle,
        d.fullName,
        d.email || null,
        d.phone,
        d.residentialLocation,
        d.workExperience,
        d.availability,
        cvPath,
        docPath
      );

    const appId = Number(res.lastInsertRowid);
    if (hasCloudDb()) {
      await createCloudJobApplication({
        jobTitle: d.positionTitle,
        fullName: d.fullName,
        email: d.email || "no-email@ecogreenliberia.com",
        phone: d.phone,
        location: d.residentialLocation,
        coverNote: `${d.workExperience}\nAvailability: ${d.availability}`,
        cvFileName: cvFile?.name,
      });
    }
    dispatchNotification({
      title: `New Job Application — ${d.positionTitle}`,
      message: `${d.fullName} (${d.residentialLocation}) applied for ${d.positionTitle}.`,
      link: "/admin?tab=careers",
      dedupKey: `jobapp-${appId}`,
      recipientEmail: d.email || null,
      templateCode: "job_application_received",
      subject: `Ecogreen Careers — Application Received`,
    });

    logAudit({ action: "CREATE_JOB_APPLICATION", entityType: "job_application", entityId: appId, ipAddress: ip });
    return NextResponse.json({ id: appId, ok: true }, { status: 201 });
  } catch (err) {
    console.error("Career apply error:", err);
    return NextResponse.json({ error: "Application submission failed." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user || !hasPermission(user, "careers.manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const { id, status, internalNotes } = await req.json();
  if (hasCloudDb() && status) {
    await updateCloudJobApplicationStatus(Number(id), String(status));
  }
  const db = getDb();
  db.prepare(
    "UPDATE job_applications SET status = COALESCE(?, status), internal_notes = COALESCE(?, internal_notes), updated_at = datetime('now') WHERE id = ?"
  ).run(status ?? null, internalNotes ?? null, Number(id));
  logAudit({ user, action: "UPDATE_JOB_APPLICATION", entityType: "job_application", entityId: id, details: { status } });
  return NextResponse.json({ ok: true });
}
