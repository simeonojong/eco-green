import React from "react";
import type { Metadata } from "next";
import { PublicShell } from "@/components/layout/PublicShell";
import { getCompanySettings } from "@/lib/data";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  const settings = getCompanySettings();
  return (
    <PublicShell>
      <section className="py-16 bg-white">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 space-y-6">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#176B3A]">Legal</p>
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-[#202B25]">
            Privacy Policy
          </h1>
          <p className="text-sm text-[#68756D] leading-relaxed">
            {settings.legal_name} (&ldquo;Ecogreen&rdquo;) respects your privacy and protects the
            personal and organizational information you share when requesting quotations,
            submitting inquiries, applying for employment, or using our Client Portal.
          </p>
          <h2 className="font-heading text-xl font-bold text-[#103D2B]">Information We Collect</h2>
          <p className="text-sm text-[#68756D] leading-relaxed">
            We collect only the contact details, property specifications, service preferences, and
            uploaded documents you voluntarily submit through our forms so we can prepare accurate
            quotations, schedule site assessments, and deliver agreed services.
          </p>
          <h2 className="font-heading text-xl font-bold text-[#103D2B]">Data Protection &amp; Access</h2>
          <p className="text-sm text-[#68756D] leading-relaxed">
            Customer records, service attachments, and recruitment CVs are stored privately with
            role-based access controls. We never sell or rent your data to third parties. For
            privacy inquiries, contact our office at {settings.address}.
          </p>
        </div>
      </section>
    </PublicShell>
  );
}
