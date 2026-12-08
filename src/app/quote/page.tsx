import React from "react";
import type { Metadata } from "next";
import { ShieldCheck, Clock, Phone, MapPin } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";
import { QuoteRequestForm } from "@/components/forms/QuoteRequestForm";
import { getCompanySettings, getPublishedServices } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Request a Free Quote",
  description:
    "Request a tailored cleaning, janitorial, facility maintenance, fumigation, or waste management quotation from Ecogreen in Monrovia, Liberia.",
};

export default async function QuotePage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string; frequency?: string; property?: string }>;
}) {
  const { service, frequency, property } = await searchParams;
  const settings = getCompanySettings();
  const services = getPublishedServices();

  return (
    <PublicShell>
      <section className="bg-[#103D2B] text-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8FD16A]">
            Online Quotation &amp; Booking
          </p>
          <h1 className="mt-2 font-heading text-3xl sm:text-5xl font-extrabold">
            Request a Free Quotation
          </h1>
          <p className="mt-3 text-base text-white/80 max-w-2xl">
            Provide your property and service details below. You will receive an immediate inquiry
            reference number, and our operations team will contact you to arrange a site assessment
            and formal proposal.
          </p>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-8 border border-[#DDE5DF] p-6 sm:p-8 bg-white">
              <QuoteRequestForm
                services={services.map((s) => ({ id: s.id, name: s.name }))}
                defaultService={service || ""}
                defaultFrequency={frequency || ""}
                defaultPropertyType={property || ""}
              />
            </div>

            <aside className="lg:col-span-4 space-y-6">
              <div className="border border-[#DDE5DF] bg-[#F5F8F4] p-6 space-y-4">
                <h2 className="font-heading text-lg font-bold text-[#103D2B]">
                  What Happens Next?
                </h2>
                <ol className="space-y-3 text-sm text-[#68756D]">
                  <li><strong className="text-[#202B25]">1. Instant Reference:</strong> Your request is logged in our CRM with a unique reference number.</li>
                  <li><strong className="text-[#202B25]">2. Operations Review:</strong> An Ecogreen officer contacts you via your preferred method.</li>
                  <li><strong className="text-[#202B25]">3. Site Assessment:</strong> Where needed, we inspect your property to size staffing and equipment.</li>
                  <li><strong className="text-[#202B25]">4. Formal Proposal:</strong> Receive a branded PDF quotation in USD or LRD.</li>
                </ol>
              </div>

              <div className="border border-[#DDE5DF] p-6 space-y-3 text-sm">
                <h3 className="font-heading text-base font-bold text-[#103D2B]">Direct Office Contact</h3>
                <p className="flex items-start gap-2 text-[#68756D]">
                  <MapPin className="h-4 w-4 text-[#176B3A] shrink-0 mt-0.5" />
                  <span>{settings.address}</span>
                </p>
                <p className="flex items-start gap-2 text-[#68756D]">
                  <Clock className="h-4 w-4 text-[#176B3A] shrink-0 mt-0.5" />
                  <span>{settings.operating_hours}</span>
                </p>
                {settings.phone_primary && (
                  <p className="flex items-start gap-2 text-[#202B25] font-medium">
                    <Phone className="h-4 w-4 text-[#176B3A] shrink-0 mt-0.5" />
                    <span>{[settings.phone_primary, settings.phone_secondary].filter(Boolean).join(" / ")}</span>
                  </p>
                )}
              </div>

              <div className="border border-[#DDE5DF] bg-[#103D2B] text-white p-6 space-y-2">
                <ShieldCheck className="h-5 w-5 text-[#8FD16A]" />
                <p className="font-heading text-sm font-bold">No Hidden Charges</p>
                <p className="text-xs text-white/75 leading-relaxed">
                  Every Ecogreen quotation is itemized transparently with clear service scope,
                  schedule, and payment terms before work begins.
                </p>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
