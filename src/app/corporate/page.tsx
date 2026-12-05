import React from "react";
import type { Metadata } from "next";
import { CheckCircle2, Building2, ShieldCheck } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";
import { QuoteRequestForm } from "@/components/forms/QuoteRequestForm";
import { getPublishedServices } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Corporate & Institutional Services",
  description:
    "Long-term cleaning contracts, building-level waste collection agreements, dedicated janitorial staffing, and multi-location facility management across Liberia.",
};

export default function CorporatePage() {
  const services = getPublishedServices();

  const contractOptions = [
    "Daily office & commercial cleaning contracts",
    "Weekly & biweekly institutional sanitation",
    "Monthly & annual facility management agreements",
    "Unified Building-Level Waste Collection Contracts (locked multi-year pricing)",
    "Dedicated uniformed janitorial personnel with on-site supervision",
    "Scheduled commercial, medical, and industrial waste haulage",
    "Multi-location cleaning & environmental management across Liberia",
    "EPA-aligned environmental audits, ESIA & waste management advisory",
  ];

  return (
    <PublicShell>
      <section className="bg-[#103D2B] text-white py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8FD16A]">
            Corporate &amp; Institutional Solutions
          </p>
          <h1 className="mt-3 font-heading text-4xl sm:text-5xl font-extrabold max-w-3xl leading-tight">
            Long-Term Facility &amp; Waste Agreements Built for Organizations.
          </h1>
          <p className="mt-4 text-base text-white/80 max-w-2xl leading-relaxed">
            Partner with Ecogreen for dependable, supervised janitorial staffing, multi-site
            facility upkeep, and MCC-compliant building-level waste collection across Monrovia and
            Liberia.
          </p>
        </div>
      </section>

      <section className="py-16 bg-[#F5F8F4] border-b border-[#DDE5DF]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-5">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#176B3A]">
                <Building2 className="h-4 w-4" />
                <span>Who We Partner With</span>
              </div>
              <h2 className="font-heading text-3xl font-bold text-[#202B25]">
                Structured Agreements for Institutions &amp; Commercial Plazas
              </h2>
              <p className="text-sm leading-relaxed text-[#68756D]">
                We serve corporate businesses, NGOs, government agencies, educational institutions,
                healthcare facilities, hotels, and property management companies seeking reliable,
                accountable long-term service delivery.
              </p>

              <div className="border border-[#DDE5DF] bg-white p-5 space-y-2">
                <div className="flex items-center gap-2 text-[#176B3A] font-heading font-bold text-sm">
                  <ShieldCheck className="h-4 w-4" />
                  <span>MCC PPP Designated Collector</span>
                </div>
                <p className="text-xs leading-relaxed text-[#68756D]">
                  Ecogreen is officially designated under the Monrovia City Corporation (MCC)
                  Public-Private Partnership Framework for District 7, Zone 1, offering unified
                  Building-Level Contracts with locked pricing and monthly compliance reporting.
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {contractOptions.map((opt) => (
                <div key={opt} className="border border-[#DDE5DF] bg-white p-4 flex items-start gap-3">
                  <CheckCircle2 className="h-4 w-4 text-[#176B3A] shrink-0 mt-0.5" />
                  <span className="text-sm text-[#202B25]">{opt}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#176B3A]">
              Corporate Proposal Request
            </p>
            <h2 className="mt-2 font-heading text-3xl font-bold text-[#202B25]">
              Request a Customized Corporate Service Proposal
            </h2>
          </div>
          <div className="border border-[#DDE5DF] p-6 sm:p-8 bg-white">
            <QuoteRequestForm
              services={services.map((s) => ({ id: s.id, name: s.name }))}
              defaultService="Corporate / Multi-Service Facility Contract"
              isCorporate
            />
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
