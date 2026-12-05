import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function EnvironmentalManifesto() {
  const pillars = [
    { label: "Think Ahead", note: "Long-term urban sanitation planning" },
    { label: "Choose Responsibly", note: "Approved disposal & waste segregation" },
    { label: "Protect Liberia", note: "Safeguarding waterways & communities" },
    { label: "Empower People", note: "Trained, safety-equipped Liberian teams" },
    { label: "Create Lasting Impact", note: "Measurable compliance & accountability" },
  ];

  return (
    <section className="py-20 lg:py-24 bg-[#F7F9F7] border-b border-[#DCE3DE]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Bold Stacked Two-Tone Manifesto Typography */}
          <div className="lg:col-span-7 space-y-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#176B3A]">
              Positioning for a Cleaner Liberia
            </p>
            <h2 className="font-heading text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold uppercase tracking-tight leading-[0.98] text-[#0D261C]">
              The <span className="text-[#569839]">Future</span> Is Built By The{" "}
              <span className="text-[#569839]">Decisions</span> We Make{" "}
              <span className="text-[#569839]">Today.</span>
            </h2>
            <p className="text-base sm:text-lg font-medium text-[#425048]">
              Think long term. <span className="text-[#176B3A] font-semibold">Better decisions. Better futures.</span>
            </p>
            <p className="text-sm leading-relaxed text-[#526058] max-w-xl">
              Sustainability starts with respect for nature and disciplined daily action. Every
              segregated bin, manifest-tracked medical pickup, and EPA-compliant environmental
              assessment brings Liberia closer to healthier cities and resilient communities.
            </p>
            <div className="pt-1">
              <Link
                href="/sustainability"
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0D261C] border-b border-[#0D261C] pb-0.5 hover:text-[#176B3A] hover:border-[#176B3A]"
              >
                <span>Read Our Sustainability Charter</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Right Ecogreen Real Operational & Campaign Collage */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            <div className="border border-[#DCE3DE] bg-white overflow-hidden">
              <img
                src="/images/ecogreen/flyer-waste-plan.jpg"
                alt="Ecogreen Things Have Changed waste management awareness campaign"
                className="h-64 sm:h-72 w-full object-cover"
                loading="lazy"
              />
            </div>
            <div className="border border-[#DCE3DE] bg-white overflow-hidden mt-6">
              <img
                src="/images/ecogreen/ops-hazardous-waste.jpg"
                alt="Ecogreen environmental specialist managing industrial waste drums"
                className="h-64 sm:h-72 w-full object-cover"
                loading="lazy"
              />
            </div>
          </div>
        </div>

        {/* 5-Pillar Horizontal Hairline Divider Bar (inspired by uploaded manifesto poster) */}
        <div className="mt-14 pt-8 border-t border-[#DCE3DE] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-y-6 divide-y sm:divide-y-0 sm:divide-x divide-[#DCE3DE]">
          {pillars.map((p, idx) => (
            <div key={p.label} className={`${idx > 0 ? "sm:pl-6" : ""} pt-3 sm:pt-0`}>
              <p className="font-heading text-xs font-extrabold uppercase tracking-wider text-[#0D261C]">
                {p.label}
              </p>
              <p className="mt-1 text-xs text-[#68756D] leading-relaxed">{p.note}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
