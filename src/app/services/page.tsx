import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";
import { getPublishedServices } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Our Services",
  description:
    "Explore Ecogreen's 7 core cleaning, janitorial, facility maintenance, fumigation, environmental consultancy, and waste management services across Liberia.",
};

export default function ServicesPage() {
  const services = getPublishedServices();

  const pillars = [
    {
      code: "PILLAR 01",
      title: "Integrated Waste Management",
      items: [
        "Domestic & Municipal Waste Management",
        "Commercial & Industrial Waste Services",
        "Medical & Bio-Hazardous Waste Management",
        "MAPOX & Hazardous Waste Handling",
      ],
    },
    {
      code: "PILLAR 02",
      title: "Environmental Health & Facility Care",
      items: [
        "Fumigation & Integrated Vector/Pest Control (IVM)",
        "Professional Janitorial & Office Sanitation",
        "Deep Cleaning & Post-Construction Cleanup",
        "Facility Cleaning & Maintenance Supervision",
      ],
    },
    {
      code: "PILLAR 03",
      title: "Environmental Consultancy & Safeguards",
      items: [
        "Environmental & Social Impact Assessments (ESIA)",
        "Resettlement Action Plans (RAP)",
        "Waste Management Surveys & Audits",
        "Air Quality Monitoring & Control Measures",
      ],
    },
    {
      code: "PILLAR 04",
      title: "Sustainable Innovation & Smart Cities",
      items: [
        "GPS Fleet Tracking & Route Optimization",
        "Smart Bin Fill-Level Sensor Advisory",
        "Digital Sanitation Reporting Dashboards",
        "Municipal Collection Efficiency Consulting",
      ],
    },
  ];

  return (
    <PublicShell>
      <section className="bg-[#103D2B] text-white py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8FD16A]">
            Comprehensive Service Catalog
          </p>
          <h1 className="mt-3 font-heading text-4xl sm:text-5xl font-extrabold max-w-3xl leading-tight">
            Professional Cleaning. Sustainable Solutions.
          </h1>
          <p className="mt-4 text-base text-white/80 max-w-2xl leading-relaxed">
            End-to-end cleaning, facility care, waste logistics, environmental safeguards, and
            smart urban sanitation across Monrovia and Liberia.
          </p>
        </div>
      </section>

      {/* 7 Dedicated Service Lines */}
      <section className="py-16 lg:py-20 bg-white border-b border-[#DDE5DF]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          {services.map((s, idx) => (
            <div
              key={s.slug}
              className="grid grid-cols-1 lg:grid-cols-12 border border-[#DDE5DF] bg-white overflow-hidden"
            >
              <div className={`lg:col-span-5 bg-[#103D2B] ${idx % 2 === 1 ? "lg:order-2" : ""}`}>
                <img
                  src={s.image_url}
                  alt={s.name}
                  className="h-full min-h-[260px] max-h-[360px] w-full object-cover"
                  loading="lazy"
                />
              </div>
              <div className="lg:col-span-7 p-8 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#65A844]">
                    0{idx + 1} — {s.pillar}
                  </p>
                  <h2 className="mt-2 font-heading text-2xl font-bold text-[#202B25]">{s.name}</h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#68756D]">{s.overview}</p>
                  <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {s.scope.slice(0, 4).map((item) => (
                      <div key={item} className="flex items-start gap-2 text-xs text-[#202B25]">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#176B3A] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="mt-6 pt-5 border-t border-[#EEF3EF] flex flex-wrap items-center gap-4">
                  <Link
                    href={`/services/${s.slug}`}
                    className="inline-flex items-center gap-2 bg-[#176B3A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#103D2B] transition-colors"
                  >
                    <span>Explore {s.name}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href={`/quote?service=${encodeURIComponent(s.name)}`}
                    className="text-xs font-semibold text-[#176B3A] hover:underline"
                  >
                    Request a Quotation
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4 Operational Pillars Matrix */}
      <section className="py-16 lg:py-20 bg-[#F5F8F4]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#176B3A]">
              Operational Capabilities
            </p>
            <h2 className="mt-2 font-heading text-3xl font-bold text-[#202B25]">
              Our Four Strategic Service Pillars
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {pillars.map((p) => (
              <div key={p.code} className="border border-[#DDE5DF] bg-white p-7">
                <p className="text-xs font-bold tracking-widest text-[#65A844]">{p.code}</p>
                <h3 className="mt-1 font-heading text-xl font-bold text-[#103D2B]">{p.title}</h3>
                <ul className="mt-4 space-y-2.5">
                  {p.items.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-[#202B25]">
                      <CheckCircle2 className="h-4 w-4 text-[#176B3A] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
