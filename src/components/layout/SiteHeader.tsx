"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  Menu,
  X,
  ChevronDown,
  ArrowRight,
  MessageCircle,
  UserCheck,
} from "lucide-react";
import { EcogreenLogo } from "@/components/brand/EcogreenLogo";
import type { CompanySettings, ServiceRecord } from "@/lib/data";

interface SiteHeaderProps {
  settings: CompanySettings;
  services: ServiceRecord[];
  whatsappUrl: string | null;
}

export function SiteHeader({ settings, services, whatsappUrl }: SiteHeaderProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);

  const navLinks = [
    { href: "/", label: "Home" },
    { href: "/about", label: "About Us" },
    { href: "/services", label: "Our Services", hasDropdown: true },
    { href: "/industries", label: "Industries" },
    { href: "/sustainability", label: "Sustainability" },
    { href: "/projects", label: "Our Projects" },
    { href: "/careers", label: "Careers" },
    { href: "/news", label: "News & Insights" },
    { href: "/contact", label: "Contact Us" },
  ];

  return (
    <header className="sticky top-0 z-50 w-full bg-white shadow-[0_1px_0_0_#DDE5DF]">
      {/* Section 1: Announcement Bar */}
      <div className="bg-[#103D2B] text-white/90 text-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-1.5 px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#8FD16A]" />
              <span>{settings.operating_hours}</span>
            </span>
            <span className="hidden md:inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#8FD16A]" />
              <span>Crown Prince Plaza, Congo Town, Monrovia</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {settings.phone_primary && (
              <a
                href={`tel:${settings.phone_primary.replace(/\s+/g, "")}`}
                className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
              >
                <Phone className="h-3.5 w-3.5 text-[#8FD16A]" />
                <span>{settings.phone_primary}</span>
              </a>
            )}
            {settings.email_general && (
              <a
                href={`mailto:${settings.email_general}`}
                className="hidden sm:inline-flex items-center gap-1.5 hover:text-white transition-colors"
              >
                <Mail className="h-3.5 w-3.5 text-[#8FD16A]" />
                <span>{settings.email_general}</span>
              </a>
            )}
            <span className="hidden lg:inline text-white/30">|</span>
            {Boolean(settings.customer_portal_enabled) && (
              <Link
                href="/portal"
                className="inline-flex items-center gap-1 text-[#8FD16A] hover:text-white font-medium transition-colors"
              >
                <UserCheck className="h-3.5 w-3.5" />
                <span>Client Portal</span>
              </Link>
            )}
            <Link
              href="/admin"
              className="text-white/70 hover:text-white transition-colors"
            >
              Staff
            </Link>
          </div>
        </div>
      </div>

      {/* Section 2: Main Navigation */}
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link href="/" className="shrink-0" aria-label="Ecogreen Home">
          <EcogreenLogo showSubtitle />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden xl:flex items-center gap-1" aria-label="Main navigation">
          {navLinks.map((link) => {
            const active = pathname === link.href || (link.href !== "/" && pathname.startsWith(link.href));
            if (link.hasDropdown) {
              return (
                <div
                  key={link.href}
                  className="relative"
                  onMouseEnter={() => setServicesOpen(true)}
                  onMouseLeave={() => setServicesOpen(false)}
                >
                  <Link
                    href={link.href}
                    className={`inline-flex items-center gap-1 px-3 py-2 text-sm font-medium transition-colors ${
                      active ? "text-[#176B3A]" : "text-[#202B25] hover:text-[#176B3A]"
                    }`}
                  >
                    {link.label}
                    <ChevronDown className="h-3.5 w-3.5 opacity-70" />
                  </Link>
                  {servicesOpen && (
                    <div className="absolute left-0 top-full pt-1 w-80">
                      <div className="border border-[#DDE5DF] bg-white shadow-lg p-2">
                        <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#68756D]">
                          Core Service Lines
                        </div>
                        {services.map((s) => (
                          <Link
                            key={s.slug}
                            href={`/services/${s.slug}`}
                            onClick={() => setServicesOpen(false)}
                            className="block px-3 py-2 text-sm text-[#202B25] hover:bg-[#F5F8F4] hover:text-[#176B3A] transition-colors"
                          >
                            {s.name}
                          </Link>
                        ))}
                        <div className="my-1.5 border-t border-[#DDE5DF]" />
                        <Link
                          href="/corporate"
                          onClick={() => setServicesOpen(false)}
                          className="flex items-center justify-between px-3 py-2 text-sm font-semibold text-[#176B3A] hover:bg-[#F5F8F4]"
                        >
                          <span>Corporate &amp; Institutional Contracts</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              );
            }
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`px-2.5 py-2 text-sm font-medium transition-colors ${
                  active ? "text-[#176B3A]" : "text-[#202B25] hover:text-[#176B3A]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop CTA */}
        <div className="hidden xl:flex items-center gap-2.5">
          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Chat on WhatsApp"
              className="inline-flex items-center justify-center border border-[#DDE5DF] p-2.5 text-[#176B3A] hover:bg-[#F5F8F4] transition-colors"
              aria-label="WhatsApp Business"
            >
              <MessageCircle className="h-4 w-4" />
            </a>
          )}
          <Link
            href="/quote"
            className="inline-flex items-center gap-2 bg-[#176B3A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#103D2B] transition-colors"
          >
            <span>Request a Quote</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Mobile menu trigger */}
        <div className="flex xl:hidden items-center gap-2">
          <Link
            href="/quote"
            className="inline-flex items-center bg-[#176B3A] px-3 py-2 text-xs font-semibold text-white hover:bg-[#103D2B]"
          >
            Request Quote
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="inline-flex items-center justify-center border border-[#DDE5DF] p-2 text-[#202B25]"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="xl:hidden border-t border-[#DDE5DF] bg-white max-h-[80vh] overflow-y-auto">
          <div className="space-y-1 px-4 py-4">
            {navLinks.map((link) => (
              <div key={link.href}>
                <Link
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="block py-2.5 text-sm font-medium text-[#202B25] hover:text-[#176B3A] border-b border-[#F0F4F1]"
                >
                  {link.label}
                </Link>
                {link.hasDropdown && (
                  <div className="pl-4 py-1 space-y-1 bg-[#F5F8F4]">
                    {services.map((s) => (
                      <Link
                        key={s.slug}
                        href={`/services/${s.slug}`}
                        onClick={() => setMobileOpen(false)}
                        className="block py-1.5 text-xs text-[#202B25] hover:text-[#176B3A]"
                      >
                        {s.name}
                      </Link>
                    ))}
                    <Link
                      href="/corporate"
                      onClick={() => setMobileOpen(false)}
                      className="block py-1.5 text-xs font-semibold text-[#176B3A]"
                    >
                      Corporate &amp; Institutional Contracts
                    </Link>
                  </div>
                )}
              </div>
            ))}
            <div className="pt-3 flex flex-col gap-2">
              <Link
                href="/quote"
                onClick={() => setMobileOpen(false)}
                className="w-full text-center bg-[#176B3A] px-4 py-3 text-sm font-semibold text-white"
              >
                Request a Free Quote
              </Link>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full text-center border border-[#176B3A] px-4 py-2.5 text-sm font-semibold text-[#176B3A]"
                >
                  Chat via WhatsApp Business
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
