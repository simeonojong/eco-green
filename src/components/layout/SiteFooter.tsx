import React from "react";
import Link from "next/link";
import { MapPin, Phone, Mail, Clock, MessageCircle, ShieldCheck } from "lucide-react";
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
    <footer className="bg-[#103D2B] text-white">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-5">
            <EcogreenLogo variant="light" showSubtitle />
            <p className="text-sm leading-relaxed text-white/75">
              Established in {settings.established_year}, {settings.legal_name} is a Liberian-owned
              professional cleaning, janitorial, facility maintenance, environmental consultancy,
              and waste management company serving Monrovia and beyond.
            </p>
            {settings.mcc_ppp_designation && (
              <div className="flex items-start gap-2.5 border border-white/15 bg-white/5 p-3.5 text-xs text-white/85">
                <ShieldCheck className="h-4 w-4 text-[#8FD16A] shrink-0 mt-0.5" />
                <span>{settings.mcc_ppp_designation}</span>
              </div>
            )}
          </div>

          {/* Company Links */}
          <div className="lg:col-span-2">
            <h3 className="font-heading text-xs font-semibold uppercase tracking-widest text-[#8FD16A]">
              Company
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/75">
              <li><Link href="/about" className="hover:text-white transition-colors">About Us</Link></li>
              <li><Link href="/corporate" className="hover:text-white transition-colors">Corporate Contracts</Link></li>
              <li><Link href="/industries" className="hover:text-white transition-colors">Industries We Serve</Link></li>
              <li><Link href="/sustainability" className="hover:text-white transition-colors">Sustainability</Link></li>
              <li><Link href="/projects" className="hover:text-white transition-colors">Our Projects</Link></li>
              <li><Link href="/careers" className="hover:text-white transition-colors">Careers</Link></li>
              <li><Link href="/news" className="hover:text-white transition-colors">News &amp; Insights</Link></li>
            </ul>
          </div>

          {/* Services Links */}
          <div className="lg:col-span-3">
            <h3 className="font-heading text-xs font-semibold uppercase tracking-widest text-[#8FD16A]">
              Our Services
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/75">
              {services.map((s) => (
                <li key={s.slug}>
                  <Link href={`/services/${s.slug}`} className="hover:text-white transition-colors">
                    {s.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact & Hours */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="font-heading text-xs font-semibold uppercase tracking-widest text-[#8FD16A]">
              Contact &amp; Office
            </h3>
            <ul className="space-y-3 text-sm text-white/80">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-[#8FD16A] shrink-0 mt-0.5" />
                <span>{settings.address}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="h-4 w-4 text-[#8FD16A] shrink-0 mt-0.5" />
                <span>{settings.operating_hours}</span>
              </li>
              {(settings.phone_primary || settings.phone_secondary) && (
                <li className="flex items-start gap-2.5">
                  <Phone className="h-4 w-4 text-[#8FD16A] shrink-0 mt-0.5" />
                  <div className="flex flex-col">
                    {settings.phone_primary && (
                      <a href={`tel:${settings.phone_primary.replace(/\s+/g, "")}`} className="hover:text-white">
                        {settings.phone_primary}
                      </a>
                    )}
                    {settings.phone_secondary && (
                      <a href={`tel:${settings.phone_secondary.replace(/\s+/g, "")}`} className="hover:text-white">
                        {settings.phone_secondary}
                      </a>
                    )}
                  </div>
                </li>
              )}
              {settings.email_general && (
                <li className="flex items-start gap-2.5">
                  <Mail className="h-4 w-4 text-[#8FD16A] shrink-0 mt-0.5" />
                  <a href={`mailto:${settings.email_general}`} className="hover:text-white">
                    {settings.email_general}
                  </a>
                </li>
              )}
            </ul>

            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 border border-[#65A844] bg-[#176B3A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#65A844] transition-colors"
              >
                <MessageCircle className="h-4 w-4" />
                <span>WhatsApp Business Click-to-Chat</span>
              </a>
            )}
          </div>
        </div>

        <div className="mt-14 border-t border-white/15 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/60">
          <p>
            &copy; {year} {settings.legal_name}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link>
            <Link href="/quote" className="hover:text-white transition-colors">Request a Quote</Link>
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
