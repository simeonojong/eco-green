import React from "react";
import type { Metadata } from "next";
import { MapPin, Briefcase, Calendar } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";
import { CareerApplicationForm } from "@/components/forms/CareerApplicationForm";
import { getPublishedJobs } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Careers & Recruitment",
  description:
    "Explore verified career opportunities with Ecogreen in Monrovia, Liberia — cleaning personnel, supervisors, waste collection crews, and administrative roles.",
};

export default function CareersPage() {
  const jobs = getPublishedJobs();

  return (
    <PublicShell>
      <section className="bg-[#103D2B] text-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8FD16A]">
            Careers at Ecogreen
          </p>
          <h1 className="mt-2 font-heading text-4xl sm:text-5xl font-extrabold max-w-3xl">
            Build a Cleaner, Healthier Liberia With Us.
          </h1>
          <p className="mt-4 text-base text-white/80 max-w-2xl">
            Ecogreen invests in trained, uniformed, and safety-equipped Liberian professionals
            across cleaning operations, supervision, waste logistics, and customer service.
          </p>
        </div>
      </section>

      <section className="py-16 bg-white border-b border-[#DDE5DF]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            {/* Published Openings Only */}
            <div className="lg:col-span-5 space-y-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#176B3A]">
                  Current Openings
                </p>
                <h2 className="mt-1 font-heading text-2xl font-bold text-[#202B25]">
                  Published Vacancies
                </h2>
              </div>

              {jobs.length === 0 ? (
                <div className="border border-[#DDE5DF] bg-[#F5F8F4] p-6 space-y-3">
                  <p className="font-heading text-base font-bold text-[#103D2B]">
                    No Active Published Vacancies Right Now
                  </p>
                  <p className="text-sm text-[#68756D] leading-relaxed">
                    Ecogreen only displays openings officially published by management. However,
                    qualified candidates in Monrovia and Liberia may submit a general application
                    for future consideration in:
                  </p>
                  <ul className="text-xs text-[#202B25] space-y-1.5 list-disc pl-4">
                    <li>Cleaning &amp; Janitorial Personnel</li>
                    <li>Janitorial Supervisors</li>
                    <li>Facility Maintenance Staff</li>
                    <li>Waste Collection &amp; Fleet Personnel</li>
                    <li>Customer Service &amp; Administrative Officers</li>
                  </ul>
                </div>
              ) : (
                <div className="space-y-4">
                  {jobs.map((job) => (
                    <div key={job.id} className="border border-[#DDE5DF] bg-[#F5F8F4] p-5 space-y-2.5">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#176B3A]">
                        {job.department}
                      </span>
                      <h3 className="font-heading text-lg font-bold text-[#202B25]">{job.title}</h3>
                      <div className="flex flex-wrap gap-3 text-xs text-[#68756D]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" /> {job.location}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Briefcase className="h-3.5 w-3.5" /> {job.employment_type}
                        </span>
                        {job.closing_date && (
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" /> Closes {job.closing_date}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-[#68756D]">{job.summary}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Application Form */}
            <div className="lg:col-span-7 border border-[#DDE5DF] p-6 sm:p-8 bg-white">
              <h2 className="font-heading text-2xl font-bold text-[#202B25] mb-2">
                Submit an Application
              </h2>
              <p className="text-sm text-[#68756D] mb-6">
                All recruitment documents are stored privately and reviewed exclusively by Ecogreen
                HR and management.
              </p>
              <CareerApplicationForm jobs={jobs.map((j) => ({ id: j.id, title: j.title }))} />
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
