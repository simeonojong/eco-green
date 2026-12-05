import React from "react";
import Link from "next/link";
import { MapPin, Phone, Mail, Clock, MessageCircle } from "lucide-react";
import { EcogreenLogo } from "@/components/brand/EcogreenLogo";
import type { CompanySettings, ServiceRecord } from "@/lib/data";

interface SiteFooterProps {
  settings: CompanySettings;
  services: ServiceRecord[];
  whatsappUrl: string | null;
}

export function SiteFooter({ settings, services, whatsappUrl }: SiteFooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-white pt-10 pb-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Signature Rounded Vibrant Green Footer Card (matching sample) */}
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#68B243] via-[#3A8E3E] to-[#176B3A] text-white px-7 pt-12 pb-6 sm:px-12 sm:pt-14">
          <div className="relative z-10 grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
            {/* Brand Column */}
            <div className="lg:col-span-4 space-y-4">
              <EcogreenLogo variant="light" />
              <p className="text-sm leading-relaxed text-white/90 max-w-xs">
                {settings.legal_name} — Liberian-owned cleaning, facility maintenance, environmental
                consultancy, and sustainable waste management since {settings.established_year}.
              </p>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#141D18] px-4 py-2 text-xs font-semibold text-white hover:bg-[#103D2B] transition-colors"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-[#8FD16A]" />
                  <span>WhatsApp Click-to-Chat</span>
                </a>
              )}
            </div>

            {/* Quick Links */}
            <div className="lg:col-span-2">
              <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-white/80">
                Quick Links
              </h3>
              <ul className="mt-4 space-y-2 text-sm text-white/90">
                <li><Link href="/" className="hover:underline">Home</Link></li>
                <li><Link href="/about" className="hover:underline">About Us</Link></li>
                <li><Link href="/services" className="hover:underline">Our Services</Link></li>
                <li><Link href="/corporate" className="hover:underline">Corporate Contracts</Link></li>
                <li><Link href="/sustainability" className="hover:underline">Sustainability</Link></li>
                <li><Link href="/projects" className="hover:underline">Our Projects</Link></li>
                <li><Link href="/careers" className="hover:underline">Careers</Link></li>
              </ul>
            </div>

            {/* Services */}
            <div className="lg:col-span-3">
              <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-white/80">
                Our Services
              </h3>
              <ul className="mt-4 space-y-2 text-sm text-white/90">
                {services.slice(0, 7).map((s) => (
                  <li key={s.slug}>
                    <Link href={`/services/${s.slug}`} className="hover:underline">
                      {s.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Contact Us */}
            <div className="lg:col-span-3 space-y-3">
              <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-white/80">
                Contact Us
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-white/90">
                <li className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-white" />
                  <span>{settings.address}</span>
                </li>
                <li className="flex items-start gap-2">
                  <Clock className="h-4 w-4 shrink-0 mt-0.5 text-white" />
                  <span>{settings.operating_hours}</span>
                </li>
                {(settings.phone_primary || settings.phone_secondary) && (
                  <li className="flex items-start gap-2">
                    <Phone className="h-4 w-4 shrink-0 mt-0.5 text-white" />
                    <span>{[settings.phone_primary, settings.phone_secondary].filter(Boolean).join(" / ")}</span>
                  </li>
                )}
                {settings.email_general && (
                  <li className="flex items-start gap-2">
                    <Mail className="h-4 w-4 shrink-0 mt-0.5 text-white" />
                    <a href={`mailto:${settings.email_general}`} className="hover:underline">
                      {settings.email_general}
                    </a>
                  </li>
                )}
              </ul>
            </div>
          </div>

          {/* Signature Oversized Cropped Wordmark (matching sample) */}
          <div
            aria-hidden="true"
            className="mt-10 -mb-10 sm:-mb-14 select-none text-center font-heading text-[4.2rem] sm:text-[7.5rem] lg:text-[10.5rem] font-extrabold leading-[0.82] tracking-tight text-white/90"
          >
            ECOgreen
          </div>
        </div>

        {/* Bottom Copyright & Legal Bar */}
        <div className="mt-5 flex flex-col sm:flex-row items-center justify-between gap-3 px-2 text-xs text-[#68756D]">
          <div className="flex flex-col sm:flex-row items-center gap-x-3 gap-y-1 text-center sm:text-left">
            <p>&copy; {year} {settings.legal_name}. All rights reserved.</p>
            <span className="hidden sm:inline text-[#CBD6CE]">|</span>
            <p>
              Built by{" "}
              <a
                href="https://www.facebook.com/search/top?q=SouMed%20Technologies%20Global"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#176B3A] hover:underline"
              >
                SouMed Technologies
              </a>
              {" · "}
              <a
                href="https://wa.me/231880755412?text=Hello%20SouMed%20Technologies%2C%20I%20saw%20the%20Ecogreen%20website%20and%20would%20like%20to%20connect."
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#202B25] hover:text-[#176B3A] hover:underline"
              >
                WhatsApp: 0880755412
              </a>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/privacy" className="hover:text-[#176B3A]">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-[#176B3A]">Terms &amp; Conditions</Link>
            <Link href="/quote" className="hover:text-[#176B3A]">Request Quote</Link>
            {Boolean(settings.customer_portal_enabled) && (
              <Link href="/portal" className="hover:text-[#176B3A]">Client Portal</Link>
            )}
            <Link href="/admin" className="hover:text-[#176B3A]">Administration</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
