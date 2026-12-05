import React from "react";
import type { Metadata } from "next";
import { MapPin, Clock, Phone, Mail, MessageCircle } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";
import { ContactForm } from "@/components/forms/ContactForm";
import { getCompanySettings, buildWhatsAppLink } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Contact Ecogreen at Crown Prince Plaza, Congo Town, Monrovia, Liberia for professional cleaning, facility maintenance, and waste management services.",
};

export default function ContactPage() {
  const settings = getCompanySettings();
  const whatsappUrl = buildWhatsAppLink(settings);

  return (
    <PublicShell>
      <section className="bg-[#103D2B] text-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8FD16A]">Contact Us</p>
          <h1 className="mt-2 font-heading text-3xl sm:text-5xl font-extrabold">
            Get in Touch With Ecogreen
          </h1>
          <p className="mt-3 text-base text-white/80 max-w-2xl">
            Reach our Monrovia office for general inquiries, corporate contract discussions, or
            scheduled site assessments.
          </p>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-5 space-y-6">
              <div className="border border-[#DDE5DF] bg-[#F5F8F4] p-7 space-y-5">
                <div>
                  <h2 className="font-heading text-xl font-bold text-[#103D2B]">
                    {settings.company_name}
                  </h2>
                  <p className="text-xs text-[#68756D] mt-0.5">{settings.legal_name}</p>
                </div>

                <div className="space-y-4 text-sm">
                  <div className="flex items-start gap-3">
                    <MapPin className="h-5 w-5 text-[#176B3A] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-[#202B25]">Office Address</p>
                      <p className="text-[#68756D]">{settings.address}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Clock className="h-5 w-5 text-[#176B3A] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-[#202B25]">Operating Hours</p>
                      <p className="text-[#68756D]">{settings.operating_hours}</p>
                    </div>
                  </div>

                  {(settings.phone_primary || settings.phone_secondary) && (
                    <div className="flex items-start gap-3">
                      <Phone className="h-5 w-5 text-[#176B3A] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-[#202B25]">Telephone</p>
                        <p className="text-[#68756D]">
                          {[settings.phone_primary, settings.phone_secondary].filter(Boolean).join("  /  ")}
                        </p>
                      </div>
                    </div>
                  )}

                  {settings.email_general && (
                    <div className="flex items-start gap-3">
                      <Mail className="h-5 w-5 text-[#176B3A] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-[#202B25]">Email</p>
                        <a href={`mailto:${settings.email_general}`} className="text-[#176B3A] hover:underline">
                          {settings.email_general}
                        </a>
                      </div>
                    </div>
                  )}
                </div>

                {whatsappUrl && (
                  <div className="pt-2">
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-full items-center justify-center gap-2 bg-[#176B3A] px-5 py-3 text-sm font-semibold text-white hover:bg-[#103D2B] transition-colors"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>Chat on WhatsApp Business</span>
                    </a>
                    <p className="mt-2 text-[11px] text-[#68756D] text-center">
                      Direct click-to-chat link to Ecogreen WhatsApp Business
                    </p>
                  </div>
                )}
              </div>

              {/* Configurable Google Maps */}
              {settings.google_maps_embed_url ? (
                <div className="border border-[#DDE5DF] overflow-hidden h-64">
                  <iframe
                    src={settings.google_maps_embed_url}
                    title="Ecogreen Office Location Map"
                    className="w-full h-full border-0"
                    loading="lazy"
                  />
                </div>
              ) : (
                <div className="border border-[#DDE5DF] bg-[#F5F8F4] p-6 text-xs text-[#68756D]">
                  <p className="font-semibold text-[#202B25] mb-1">Location: Crown Prince Plaza, Congo Town</p>
                  <p>
                    Tubman Boulevard, Congo Town, Monrovia, Liberia. Interactive map embed can be
                    activated anytime from Administration &rarr; Company Settings after pin
                    verification.
                  </p>
                </div>
              )}
            </div>

            <div className="lg:col-span-7 border border-[#DDE5DF] p-6 sm:p-8 bg-white">
              <h2 className="font-heading text-2xl font-bold text-[#202B25] mb-6">
                Send Us a Message
              </h2>
              <ContactForm />
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
