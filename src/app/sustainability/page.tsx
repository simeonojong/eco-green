import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Leaf, ShieldCheck, Recycle, Users, HeartPulse, CheckCircle2, ArrowRight } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";
import { EnvironmentalManifesto } from "@/components/home/EnvironmentalManifesto";
import { WastePlanChecker } from "@/components/home/WastePlanChecker";

export const metadata: Metadata = {
  title: "Sustainability — Our Commitment to a Greener Liberia",
  description:
    "Explore Ecogreen's commitment to responsible waste management, segregation, employee health and safety, and environmentally conscious cleaning across Liberia.",
};

export default function SustainabilityPage() {
  const commitments = [
    {
      icon: Recycle,
      title: "Responsible Waste Management",
      desc: "All collected domestic, commercial, and institutional waste is transported strictly to Monrovia City Corporation (MCC) approved disposal sites, preventing illegal dumping.",
    },
    {
      icon: Leaf,
      title: "Cleaner Workplaces & Communities",
      desc: "Through our District 7, Zone 1 PPP designation and community partnerships, we work to keep commercial corridors, residential neighborhoods, and public spaces hygienic.",
    },
    {
      icon: ShieldCheck,
      title: "Environmentally Conscious Cleaning Practices",
      desc: "We prioritize effective, low-toxicity cleaning agents and approved Integrated Vector Management (IVM) treatments that protect indoor air quality and local waterways.",
    },
    {
      icon: CheckCircle2,
      title: "Waste Reduction & Segregation",
      desc: "We support commercial buildings, hospitals, and offices with point-of-generation waste segregation guidance separating general refuse from bio-hazardous and specialized streams.",
    },
    {
      icon: Users,
      title: "Environmental Awareness",
      desc: "We engage facility managers, building tenants, and communities on proper bin usage, scheduled pickup compliance, and shared responsibility for urban cleanliness.",
    },
    {
      icon: HeartPulse,
      title: "Employee Health & Safety",
      desc: "Every Ecogreen field technician is trained and equipped with appropriate personal protective equipment (PPE), including reflective vests, boots, masks, respirators, and gloves.",
    },
    {
      icon: Leaf,
      title: "Sustainable Facility Management",
      desc: "Preventive maintenance and scheduled inspections preserve building materials, improve sanitation efficiency, and reduce unnecessary chemical and water waste.",
    },
    {
      icon: ShieldCheck,
      title: "Responsible Resource Utilization",
      desc: "Optimized compactor truck routing and disciplined fleet maintenance minimize fuel consumption and operational disruptions.",
    },
  ];

  return (
    <PublicShell>
      <section className="bg-[#103D2B] text-white py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8FD16A]">
            Environmental Stewardship
          </p>
          <h1 className="mt-3 font-heading text-4xl sm:text-5xl font-extrabold max-w-3xl leading-tight">
            Our Commitment to a Greener Liberia
          </h1>
          <p className="mt-4 text-base text-white/80 max-w-2xl leading-relaxed">
            A Cleaner Today. A Greener Tomorrow. Ecogreen combines disciplined sanitation
            operations, EPA-aligned environmental consultancy, and accountable waste disposal to
            protect public health and Liberia&apos;s natural environment.
          </p>
        </div>
      </section>

      <section className="py-16 lg:py-20 bg-white border-b border-[#DDE5DF]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {commitments.map((c) => {
              const Icon = c.icon;
              return (
                <div key={c.title} className="border border-[#DDE5DF] bg-white p-6">
                  <Icon className="h-5 w-5 text-[#176B3A]" />
                  <h2 className="mt-4 font-heading text-base font-bold text-[#202B25]">{c.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#68756D]">{c.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Manifesto Band */}
      <EnvironmentalManifesto />

      {/* Interactive Waste Plan Checker */}
      <section className="py-16 bg-white border-b border-[#DDE5DF]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <WastePlanChecker />
        </div>
      </section>

      {/* Future Environmental Impact Reporting (transparent, zero invented metrics) */}
      <section className="py-16 bg-[#F5F8F4]">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="border border-[#DDE5DF] bg-white p-8 sm:p-10 space-y-4">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#176B3A]">
              Transparency &amp; Reporting
            </p>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#202B25]">
              Verified Environmental Impact Reporting
            </h2>
            <p className="text-sm leading-relaxed text-[#68756D]">
              Ecogreen is committed to factual, auditable reporting. Rather than publishing
              unverified estimates, we maintain operational manifests, MCC compliance reports, and
              waste audit records for our institutional clients. Verified annual environmental
              impact summaries will be published in this section as audited datasets are compiled
              and approved by management.
            </p>
            <div className="pt-2">
              <Link
                href="/services/environmental-consultancy"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#176B3A] hover:text-[#103D2B]"
              >
                <span>Explore Environmental Consultancy &amp; Waste Audits</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
