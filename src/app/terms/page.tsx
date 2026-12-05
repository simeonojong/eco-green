import React from "react";
import type { Metadata } from "next";
import { PublicShell } from "@/components/layout/PublicShell";
import { getCompanySettings } from "@/lib/data";

export const metadata: Metadata = { title: "Terms of Service" };

export default function TermsPage() {
  const settings = getCompanySettings();
  return (
    <PublicShell>
      <section className="py-16 bg-white">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 space-y-6">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#176B3A]">Legal</p>
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-[#202B25]">
            Terms of Service
          </h1>
          <p className="text-sm text-[#68756D] leading-relaxed">
            These Terms govern your use of the {settings.legal_name} corporate website, quotation
            request platform, and customer portal.
          </p>
          <h2 className="font-heading text-xl font-bold text-[#103D2B]">Quotations &amp; Service Confirmation</h2>
          <p className="text-sm text-[#68756D] leading-relaxed">
            Submitting an online quotation request generates a tracking reference number and does
            not constitute a confirmed appointment or binding final price. All pricing, schedules,
            and service scopes are formalized through an official Ecogreen quotation or signed
            service agreement following review or site assessment.
          </p>
          <h2 className="font-heading text-xl font-bold text-[#103D2B]">Safety &amp; Compliance</h2>
          <p className="text-sm text-[#68756D] leading-relaxed">
            Specialized services including fumigation, medical/bio-hazardous waste handling, and
            industrial waste disposal require adherence to Ecogreen pre-service and post-service
            safety protocols and applicable Liberian regulatory standards.
          </p>
        </div>
      </section>
    </PublicShell>
  );
}
