"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, RotateCcw } from "lucide-react";

type FacilityType = "commercial" | "healthcare" | "corporate" | "industrial" | "residential";
type NeedType = "waste" | "medical" | "building" | "fumigation" | "consultancy";

const RECOMMENDATIONS: Record<
  string,
  {
    title: string;
    serviceParam: string;
    summary: string;
    checklist: string[];
  }
> = {
  medical: {
    title: "Medical & Bio-Hazardous Waste Management Program",
    serviceParam: "Integrated Waste Management & Disposal",
    summary:
      "Color-coded point-of-generation segregation, puncture-proof containment, PPE-equipped collection, and manifest-tracked regulated disposal.",
    checklist: [
      "Red bio-hazard containment & sharps segregation setup",
      "Manifest-tracked chain-of-custody transport",
      "Scheduled clinical pickup & compliance documentation",
    ],
  },
  building: {
    title: "Unified Building-Level Waste Collection Contract",
    serviceParam: "Building-Level & Commercial Waste Haulage",
    summary:
      "Single lump-sum contract covering every tenant and shop in your building with locked multi-year pricing and daily MCC-compliant haulage.",
    checklist: [
      "Daily compactor truck clearance (up to 7 days/week)",
      "Transport strictly to MCC-approved disposal sites",
      "Monthly accountability reports to building management",
    ],
  },
  fumigation: {
    title: "Integrated Vector & Pest Management (IVM)",
    serviceParam: "Fumigation & Vector Control (IVM)",
    summary:
      "Preventive and targeted low-toxicity fumigation for shipping containers, warehouses, offices, and residential compounds.",
    checklist: [
      "On-site pest risk & breeding zone inspection",
      "PPE-certified application with approved low-toxicity agents",
      "Written post-treatment ventilation & re-entry guidelines",
    ],
  },
  consultancy: {
    title: "EPA-Aligned Environmental Consultancy & Safeguards",
    serviceParam: "Environmental Consultancy & Safeguards",
    summary:
      "Technical ESIA studies, Resettlement Action Plans (RAP), waste characterization audits, air quality monitoring, and smart sanitation planning.",
    checklist: [
      "Baseline environmental & socio-economic assessments",
      "EPA Liberia & international donor safeguard alignment",
      "Actionable Environmental Management Plan (EMP)",
    ],
  },
  waste: {
    title: "Scheduled Integrated Waste Collection & Sanitation Plan",
    serviceParam: "Integrated Waste Management & Disposal",
    summary:
      "Dependable door-to-door or commercial waste haulage paired with bin servicing, segregation guidance, and optional facility sanitation.",
    checklist: [
      "Dedicated pickup schedule tailored to your waste volume",
      "Approved containment & segregation guidance",
      "Reliable Monrovia routing with direct operations support",
    ],
  },
};

export function WastePlanChecker() {
  const [facility, setFacility] = useState<FacilityType>("commercial");
  const [need, setNeed] = useState<NeedType>("building");
  const [frequency, setFrequency] = useState("Daily");
  const [showResult, setShowResult] = useState(false);

  const rec = RECOMMENDATIONS[need] || RECOMMENDATIONS.waste;

  return (
    <div className="border border-[#DCE3DE] bg-white">
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left Interactive Prompt */}
        <div className="lg:col-span-5 bg-[#0D261C] text-white p-8 sm:p-10 flex flex-col justify-between">
          <div className="space-y-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#8FD16A]">
              Interactive Readiness Check
            </p>
            <h2 className="font-heading text-3xl sm:text-4xl font-extrabold leading-tight">
              Things Have Changed. Is Your Waste Management Plan Up to Date?
            </h2>
            <p className="text-sm leading-relaxed text-white/75">
              Answer three quick questions about your facility or property to see the right
              Ecogreen compliance and collection plan for your needs in Liberia.
            </p>
          </div>
          <div className="mt-8 pt-6 border-t border-white/15 flex items-center gap-4">
            <img
              src="/images/ecogreen/flyer-skip-bin.jpg"
              alt="Ecogreen commercial waste skip container"
              className="h-16 w-16 object-cover border border-white/20 shrink-0"
              loading="lazy"
            />
            <p className="text-xs text-white/75 leading-relaxed">
              Designed for commercial plazas, hospitals, ministries, NGOs, industrial sites, and
              households across Monrovia and beyond.
            </p>
          </div>
        </div>

        {/* Right Interactive Selector / Result */}
        <div className="lg:col-span-7 p-8 sm:p-10">
          {!showResult ? (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#0D261C] mb-2.5">
                  1. Select Your Facility Type
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: "commercial", label: "Commercial Building / Plaza" },
                    { id: "corporate", label: "Corporate / NGO / Ministry" },
                    { id: "healthcare", label: "Hospital / Clinic / Lab" },
                    { id: "industrial", label: "Industrial / Warehouse / Port" },
                    { id: "residential", label: "Residential Estate / Home" },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setFacility(opt.id as FacilityType);
                        if (opt.id === "healthcare") setNeed("medical");
                        else if (opt.id === "commercial") setNeed("building");
                      }}
                      className={`px-3.5 py-2 text-xs font-semibold border transition-colors ${
                        facility === opt.id
                          ? "border-[#176B3A] bg-[#176B3A] text-white"
                          : "border-[#DCE3DE] bg-[#F7F9F7] text-[#25312B] hover:border-[#0D261C]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#0D261C] mb-2.5">
                  2. Primary Environmental or Waste Priority
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    { id: "building", label: "Building-Level Waste Contract" },
                    { id: "waste", label: "Scheduled Waste Collection" },
                    { id: "medical", label: "Medical / Bio-Hazardous Waste" },
                    { id: "fumigation", label: "Fumigation & Vector Control" },
                    { id: "consultancy", label: "ESIA / Waste Audit / Consultancy" },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setNeed(opt.id as NeedType)}
                      className={`px-3.5 py-2.5 text-left text-xs font-semibold border transition-colors ${
                        need === opt.id
                          ? "border-[#0D261C] bg-[#0D261C] text-white"
                          : "border-[#DCE3DE] bg-white text-[#25312B] hover:border-[#176B3A]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#0D261C] mb-2.5">
                  3. Preferred Service Cadence
                </p>
                <div className="flex flex-wrap gap-2">
                  {["Daily", "Weekly", "Monthly Contract", "One-Time / Project"].map((freq) => (
                    <button
                      key={freq}
                      type="button"
                      onClick={() => setFrequency(freq)}
                      className={`px-3.5 py-2 text-xs font-semibold border transition-colors ${
                        frequency === freq
                          ? "border-[#176B3A] bg-[#F5F8F4] text-[#176B3A]"
                          : "border-[#DCE3DE] text-[#526058] hover:border-[#0D261C]"
                      }`}
                    >
                      {freq}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setShowResult(true)}
                  className="inline-flex items-center gap-2 bg-[#176B3A] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#0D261C] transition-colors"
                >
                  <span>Generate Recommended Plan</span>
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#176B3A]">
                  Tailored Ecogreen Plan • {frequency}
                </span>
                <button
                  type="button"
                  onClick={() => setShowResult(false)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#526058] hover:text-[#0D261C]"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Adjust Answers
                </button>
              </div>

              <h3 className="font-heading text-2xl font-bold text-[#0D261C]">{rec.title}</h3>
              <p className="text-sm leading-relaxed text-[#526058]">{rec.summary}</p>

              <ul className="space-y-2.5 pt-1">
                {rec.checklist.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-[#0D261C]">
                    <CheckCircle2 className="h-4 w-4 text-[#176B3A] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-4 border-t border-[#DCE3DE] flex flex-wrap items-center gap-3">
                <Link
                  href={`/quote?service=${encodeURIComponent(rec.serviceParam)}&frequency=${encodeURIComponent(
                    frequency === "Monthly Contract"
                      ? "Monthly"
                      : frequency === "One-Time / Project"
                        ? "One-time service"
                        : frequency
                  )}&property=${encodeURIComponent(
                    facility === "commercial"
                      ? "Commercial Building / Plaza"
                      : facility === "corporate"
                        ? "Corporate Office"
                        : facility === "healthcare"
                          ? "Hospital / Clinic"
                          : facility === "industrial"
                            ? "Industrial Facility"
                            : "Residential Home"
                  )}`}
                  className="inline-flex items-center gap-2 bg-[#0D261C] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#176B3A] transition-colors"
                >
                  <span>Request Quote for This Plan</span>
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/corporate"
                  className="text-xs font-semibold text-[#176B3A] hover:underline"
                >
                  Need a multi-year corporate agreement?
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
