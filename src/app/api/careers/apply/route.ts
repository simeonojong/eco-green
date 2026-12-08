import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser, hasPermission, logAudit } from "@/lib/auth";
import { dispatchNotification, checkRateLimit } from "@/lib/notifications";
import { sendBrandedEmail, buildEmailWrapper } from "@/lib/email";
import { getCompanySettings } from "@/lib/data";
import {
  hasCloudDb,
  createCloudJobApplication,
  listCloudJobApplications,
  updateCloudJobApplicationStatus,
} from "@/lib/neon-workflow";

const appSchema = z.object({
  jobListingId: z.coerce.number().optional().nullable(),
  positionTitle: z.string().trim().min(2, "Please select a position.").max(150),
  fullName: z.string().trim().min(2, "Please enter your full name.").max(120),
  email: z.string().trim().email("Please enter a valid email address.").optional().or(z.literal("")),
  phone: z.string().trim().min(6, "Please enter a valid phone number.").max(40),
  residentialLocation: z.string().trim().min(2, "Please enter your residential location.").max(150),
  workExperience: z.string().trim().min(5, "Please summarize your work experience.").max(3000),
  availability: z.string().trim().min(2).max(120),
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
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        { error: firstIssue?.message || "Please complete all required application fields." },
        { status: 400 }
      );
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
    });

    const settings = getCompanySettings();
    const careersEmail = settings.email_careers || settings.email_general || "ecogreenlr@gmail.com";
    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://eco-green-iota.vercel.app").replace(/\/$/, "");
    const officePhone = [settings.phone_primary, settings.phone_secondary].filter(Boolean).join(" / ") || "+231 888 603603 / +231 776 603603";

    // 1. Automatically email the Ecogreen HR / company inbox
    await sendBrandedEmail({
      to: careersEmail,
      subject: `New Employment Application: ${d.positionTitle} — ${d.fullName}`,
      templateCode: "team_job_application",
      dedupKey: `team-jobapp-${appId}-${Date.now()}`,
      html: buildEmailWrapper(
        `New Employment Application Received`,
        `
          <p>A new candidate has submitted an employment application on the EcoGreen website and it has been logged in the Recruitment Desk:</p>
          <table style="width:100%; border-collapse:collapse; margin:14px 0; font-size:13px;">
            <tr><td style="padding:6px 0; color:#68756D; width:36%;">Applicant Name:</td><td style="padding:6px 0; font-weight:700;">${d.fullName}</td></tr>
            <tr><td style="padding:6px 0; color:#68756D;">Position Applied For:</td><td style="padding:6px 0; font-weight:700; color:#176B3A;">${d.positionTitle}</td></tr>
            <tr><td style="padding:6px 0; color:#68756D;">Phone:</td><td style="padding:6px 0;">${d.phone}</td></tr>
            <tr><td style="padding:6px 0; color:#68756D;">Email:</td><td style="padding:6px 0;">${d.email || "Not provided"}</td></tr>
            <tr><td style="padding:6px 0; color:#68756D;">Residential Location:</td><td style="padding:6px 0;">${d.residentialLocation}</td></tr>
            <tr><td style="padding:6px 0; color:#68756D;">Availability:</td><td style="padding:6px 0;">${d.availability}</td></tr>
            ${cvFile ? `<tr><td style="padding:6px 0; color:#68756D;">CV / Resume Attached:</td><td style="padding:6px 0;">${cvFile.name}</td></tr>` : ""}
          </table>
          <div style="background:#F5F8F4; border-left:3px solid #176B3A; padding:12px; margin:12px 0;">
            <strong>Work Experience Summary:</strong><br/>
            ${d.workExperience.replace(/\n/g, "<br/>")}
          </div>
          <p style="margin-top:18px;">
            <a href="${siteUrl}/admin" style="background:#176B3A; color:#ffffff; padding:11px 20px; text-decoration:none; font-weight:600; display:inline-block;">
              Review Application in Admin Dashboard
            </a>
          </p>
        `
      ),
    });

    // 2. Automatically send a warm, professional confirmation letter to the applicant
    if (d.email) {
      await sendBrandedEmail({
        to: d.email,
        subject: `Thank You for Applying, ${d.fullName} — EcoGreen Careers (${d.positionTitle})`,
        templateCode: "job_application_received",
        dedupKey: `cust-jobapp-${appId}-${Date.now()}`,
        html: buildEmailWrapper(
          `Thank You for Your Interest in Joining EcoGreen`,
          `
            <p>Dear ${d.fullName},</p>
            <p>Warm greetings from <strong>ECO-GREEN Environmental &amp; Waste Solutions Inc.</strong></p>
            <p>Thank you for taking the time to apply for the <strong>${d.positionTitle}</strong> role with us. We are pleased to confirm that your employment application has been safely received by our Human Resources &amp; Management team.</p>

            <div style="background:#F5F8F4; border:1px solid #DDE5DF; padding:16px; margin:18px 0;">
              <p style="margin:0 0 10px 0; font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:0.06em; color:#103D2B;">
                Summary of Your Application
              </p>
              <table style="width:100%; border-collapse:collapse; font-size:13px;">
                <tr><td style="padding:5px 0; color:#68756D; width:38%;">Applicant Name:</td><td style="padding:5px 0; font-weight:600;">${d.fullName}</td></tr>
                <tr><td style="padding:5px 0; color:#68756D;">Position Applied For:</td><td style="padding:5px 0; font-weight:700; color:#176B3A;">${d.positionTitle}</td></tr>
                <tr><td style="padding:5px 0; color:#68756D;">Residential Location:</td><td style="padding:5px 0;">${d.residentialLocation}</td></tr>
                <tr><td style="padding:5px 0; color:#68756D;">Availability:</td><td style="padding:5px 0;">${d.availability}</td></tr>
                ${cvFile ? `<tr><td style="padding:5px 0; color:#68756D;">CV / Resume Uploaded:</td><td style="padding:5px 0;">${cvFile.name}</td></tr>` : ""}
              </table>
            </div>

            <p>Our recruitment team carefully reviews every application against our operational needs. Should your qualifications match an active or upcoming opening, we will contact you directly by telephone (<strong>${d.phone}</strong>) or email to arrange an interview.</p>

            <p>We sincerely appreciate your desire to contribute to cleaner spaces and healthier communities across Liberia.</p>

            <p style="margin-top:20px;">
              Warm regards,<br/>
              <strong>Human Resources &amp; Recruitment Team</strong><br/>
              ECO-GREEN Environmental &amp; Waste Solutions Inc.<br/>
              <span style="font-size:12px; color:#68756D;">Crown Prince Plaza, Congo Town, Tubman Blvd, Monrovia, Liberia &bull; ${officePhone} &bull; ${careersEmail}</span>
            </p>
          `
        ),
      });
    }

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
  const { id, status } = await req.json();
  if (hasCloudDb() && status) {
    await updateCloudJobApplicationStatus(Number(id), String(status));
  }
  const db = getDb();
  db.prepare(
    "UPDATE job_applications SET status = COALESCE(?, status), updated_at = datetime('now') WHERE id = ?"
  ).run(status ?? null, Number(id));
  logAudit({ user, action: "UPDATE_JOB_APPLICATION", entityType: "job_application", entityId: id, details: { status } });
  return NextResponse.json({ ok: true });
}
