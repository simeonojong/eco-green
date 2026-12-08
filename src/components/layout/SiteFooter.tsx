import React from "react";
import Link from "next/link";
import { MapPin, Phone, Mail, Clock, MessageCircle } from "lucide-react";
import { EcogreenLogo } from "@/components/brand/EcogreenLogo";
import { NewsletterSignupBar } from "@/components/forms/NewsletterSignupBar";
import type { CompanySettings, ServiceRecord } from "@/lib/data";

interface SiteFooterProps {
  settings: CompanySettings;
  services: ServiceRecord[];
  whatsappUrl: string | null;
}

export function SiteFooter({ settings, services, whatsappUrl }: SiteFooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#0D261C] text-white border-t border-white/10">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <NewsletterSignupBar />
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-5">
            <EcogreenLogo variant="light" showSubtitle />
            <p className="text-sm leading-relaxed text-white/70 max-w-sm">
              {settings.legal_name} is a 100% Liberian-owned waste management and environmental
              solutions agency established in {settings.established_year}, serving Monrovia and
              institutions across Liberia.
            </p>
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 border border-white/25 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#176B3A] hover:border-[#176B3A] transition-colors"
              >
                <MessageCircle className="h-3.5 w-3.5 text-[#8FD16A]" />
                <span>WhatsApp Business</span>
              </a>
            )}
          </div>

          {/* Organization */}
          <div className="lg:col-span-2">
            <h3 className="font-heading text-[11px] font-bold uppercase tracking-[0.16em] text-[#8FD16A]">
              Organization
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/75">
              <li><Link href="/about" className="hover:text-white transition-colors">About Us</Link></li>
              <li><Link href="/corporate" className="hover:text-white transition-colors">Corporate Contracts</Link></li>
              <li><Link href="/industries" className="hover:text-white transition-colors">Industries</Link></li>
              <li><Link href="/sustainability" className="hover:text-white transition-colors">Sustainability</Link></li>
              <li><Link href="/projects" className="hover:text-white transition-colors">Verified Projects</Link></li>
              <li><Link href="/careers" className="hover:text-white transition-colors">Careers</Link></li>
              <li><Link href="/news" className="hover:text-white transition-colors">News &amp; Insights</Link></li>
            </ul>
          </div>

          {/* Solutions */}
          <div className="lg:col-span-3">
            <h3 className="font-heading text-[11px] font-bold uppercase tracking-[0.16em] text-[#8FD16A]">
              Capabilities
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/75">
              {services.slice(0, 7).map((s) => (
                <li key={s.slug}>
                  <Link href={`/services/${s.slug}`} className="hover:text-white transition-colors">
                    {s.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Office & Contact */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="font-heading text-[11px] font-bold uppercase tracking-[0.16em] text-[#8FD16A]">
              Monrovia Headquarters
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-white/75">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-[#8FD16A]" />
                <span>{settings.address}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="h-4 w-4 shrink-0 mt-0.5 text-[#8FD16A]" />
                <span>{settings.operating_hours}</span>
              </li>
              {(settings.phone_primary || settings.phone_secondary) && (
                <li className="flex items-start gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 mt-0.5 text-[#8FD16A]" />
                  <span>{[settings.phone_primary, settings.phone_secondary].filter(Boolean).join(" / ")}</span>
                </li>
              )}
              {settings.email_general && (
                <li className="flex items-start gap-2.5">
                  <Mail className="h-4 w-4 shrink-0 mt-0.5 text-[#8FD16A]" />
                  <a href={`mailto:${settings.email_general}`} className="hover:text-white">
                    {settings.email_general}
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        {/* Bottom Copyright, SouMed Credit & Legal */}
        <div className="mt-14 border-t border-white/10 pt-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-white/60">
          <div className="flex flex-col sm:flex-row items-center gap-x-3 gap-y-1 text-center sm:text-left">
            <p>&copy; {year} {settings.legal_name}. All rights reserved.</p>
            <span className="hidden sm:inline text-white/25">|</span>
            <p>
              Built by{" "}
              <a
                href="https://www.facebook.com/search/top?q=SouMed%20Technologies%20Global"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#8FD16A] hover:underline"
              >
                SouMed Technologies
              </a>
              {" · "}
              <a
                href="https://wa.me/231880755412?text=Hello%20SouMed%20Technologies%2C%20I%20saw%20the%20Ecogreen%20website%20and%20would%20like%20to%20connect."
                target="_blank"
                rel="noopener noreferrer"
                className="text-white/80 hover:text-white hover:underline"
              >
                WhatsApp: 0880755412
              </a>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link>
            {Boolean(settings.customer_portal_enabled) && (
              <Link href="/portal" className="hover:text-white transition-colors">Client Portal</Link>
            )}
            <Link href="/admin" className="hover:text-white transition-colors">Administration</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
