import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, Calendar, ArrowRight } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";
import { getPublishedProjects } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Our Projects & Operations",
  description:
    "View verified Ecogreen field operations, MCC District 7 Zone 1 waste collection, partnerships, and environmental services in Liberia.",
};

export default function ProjectsPage() {
  const projects = getPublishedProjects();

  return (
    <PublicShell>
      <section className="bg-[#103D2B] text-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8FD16A]">
            Verified Portfolio
          </p>
          <h1 className="mt-2 font-heading text-4xl sm:text-5xl font-extrabold">
            Our Projects &amp; Field Operations
          </h1>
          <p className="mt-3 text-base text-white/80 max-w-2xl">
            Documented Ecogreen waste collection operations, partnerships, fumigation campaigns,
            and specialized environmental handling across Monrovia and Liberia.
          </p>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {projects.length === 0 ? (
            <div className="border border-[#DDE5DF] bg-[#F5F8F4] p-12 text-center">
              <p className="font-heading text-lg font-bold text-[#202B25]">
                Verified Project Portfolio Coming Soon
              </p>
              <p className="mt-2 text-sm text-[#68756D]">
                Ecogreen publishes only verified, management-approved projects and operations.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {projects.map((p) => (
                <article key={p.slug} className="border border-[#DDE5DF] bg-white flex flex-col">
                  <div className="h-72 overflow-hidden border-b border-[#DDE5DF] bg-[#103D2B]">
                    <img
                      src={p.cover_image}
                      alt={p.title}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-7 flex-1 flex flex-col">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#176B3A]">
                      {p.service_category}
                    </span>
                    <h2 className="mt-2 font-heading text-2xl font-bold text-[#202B25]">
                      {p.title}
                    </h2>
                    <div className="mt-3 flex flex-wrap gap-4 text-xs text-[#68756D]">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[#176B3A]" />
                        {p.location}
                      </span>
                      {p.completion_date && (
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-[#176B3A]" />
                          {p.completion_date}
                        </span>
                      )}
                    </div>
                    <p className="mt-4 text-sm leading-relaxed text-[#68756D] flex-1">
                      {p.description}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}

          <div className="mt-14 bg-[#103D2B] text-white p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <h3 className="font-heading text-xl font-bold">
                Discuss Your Facility or Environmental Project
              </h3>
              <p className="mt-1 text-sm text-white/75">
                Request a site assessment or formal proposal from our Monrovia operations team.
              </p>
            </div>
            <Link
              href="/quote"
              className="inline-flex items-center gap-2 bg-[#65A844] px-6 py-3 text-sm font-semibold text-white hover:bg-[#176B3A]"
            >
              <span>Request a Quote</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
