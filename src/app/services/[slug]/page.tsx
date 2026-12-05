import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2, ShieldAlert, ArrowLeft } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";
import { FaqAccordion } from "@/components/ui/FaqAccordion";
import { getServiceBySlug, getPublishedServices } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const service = getServiceBySlug(slug);
  if (!service) return { title: "Service Not Found" };
  return {
    title: service.meta_title || service.name,
    description: service.meta_description || service.short_description,
  };
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const service = getServiceBySlug(slug);
  if (!service) notFound();

  const otherServices = getPublishedServices().filter((s) => s.slug !== service.slug);

  return (
    <PublicShell>
      {/* Hero */}
      <section className="bg-[#103D2B] text-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/services"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8FD16A] hover:text-white mb-6"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to All Services</span>
          </Link>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8FD16A]">
                {service.pillar}
              </p>
              <h1 className="font-heading text-3xl sm:text-5xl font-extrabold leading-tight">
                {service.name}
              </h1>
              <p className="text-base text-white/80 leading-relaxed">{service.overview}</p>
              <div className="pt-3 flex flex-wrap gap-3">
                <Link
                  href={`/quote?service=${encodeURIComponent(service.name)}`}
                  className="inline-flex items-center gap-2 bg-[#65A844] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#176B3A] transition-colors"
                >
                  <span>Request a Quote for This Service</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/corporate"
                  className="inline-flex items-center gap-2 border border-white/30 px-5 py-3.5 text-sm font-semibold text-white hover:bg-white/10"
                >
                  <span>Corporate Contract Inquiry</span>
                </Link>
              </div>
            </div>
            <div className="lg:col-span-5">
              <img
                src={service.image_url}
                alt={service.name}
                className="w-full h-72 sm:h-80 object-cover border border-white/15"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Scope & Benefits */}
      <section className="py-16 bg-white border-b border-[#DDE5DF]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-7 space-y-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#176B3A]">
                  Service Scope
                </p>
                <h2 className="mt-2 font-heading text-2xl sm:text-3xl font-bold text-[#202B25]">
                  What Is Included
                </h2>
              </div>
              <ul className="space-y-3">
                {service.scope.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 border border-[#DDE5DF] bg-[#F5F8F4] p-4 text-sm text-[#202B25]"
                  >
                    <CheckCircle2 className="h-4 w-4 text-[#176B3A] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              {service.safety_note && (
                <div className="border-l-4 border-[#176B3A] bg-[#F5F8F4] p-5 flex items-start gap-3">
                  <ShieldAlert className="h-5 w-5 text-[#176B3A] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-heading text-sm font-bold text-[#103D2B]">
                      Safety &amp; Regulatory Compliance
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#68756D]">
                      {service.safety_note}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 space-y-8">
              <div className="border border-[#DDE5DF] p-6 bg-white">
                <h3 className="font-heading text-lg font-bold text-[#103D2B]">Key Benefits</h3>
                <ul className="mt-4 space-y-3">
                  {service.benefits.map((b) => (
                    <li key={b} className="flex items-start gap-2.5 text-sm text-[#68756D]">
                      <CheckCircle2 className="h-4 w-4 text-[#65A844] shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border border-[#DDE5DF] p-6 bg-[#F5F8F4]">
                <h3 className="font-heading text-lg font-bold text-[#103D2B]">
                  Ideal Target Customers
                </h3>
                <ul className="mt-4 space-y-2">
                  {service.target_customers.map((t) => (
                    <li key={t} className="text-sm text-[#202B25] flex items-center gap-2">
                      <span className="h-1.5 w-1.5 bg-[#176B3A]" />
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Process */}
      {service.process.length > 0 && (
        <section className="py-16 bg-[#F5F8F4] border-b border-[#DDE5DF]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#202B25] mb-8">
              How We Deliver {service.name}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {service.process.map((p) => (
                <div key={p.step} className="border border-[#DDE5DF] bg-white p-6">
                  <p className="font-heading text-base font-bold text-[#176B3A]">{p.step}</p>
                  <p className="mt-2 text-sm text-[#68756D] leading-relaxed">{p.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FAQs */}
      {service.faqs.length > 0 && (
        <section className="py-16 bg-white border-b border-[#DDE5DF]">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-heading text-2xl font-bold text-[#202B25] mb-6">
              Frequently Asked Questions
            </h2>
            <FaqAccordion items={service.faqs.map((f) => ({ question: f.q, answer: f.a }))} />
          </div>
        </section>
      )}

      {/* Other Services */}
      <section className="py-14 bg-[#F5F8F4]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h3 className="font-heading text-lg font-bold text-[#202B25] mb-5">
            Explore Other Ecogreen Services
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {otherServices.map((o) => (
              <Link
                key={o.slug}
                href={`/services/${o.slug}`}
                className="border border-[#DDE5DF] bg-white p-4 hover:border-[#176B3A] flex items-center justify-between"
              >
                <span className="text-sm font-semibold text-[#202B25]">{o.name}</span>
                <ArrowRight className="h-4 w-4 text-[#176B3A] shrink-0" />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
