"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Phone, Menu, X, ChevronDown, ArrowUpRight, Clock, MapPin } from "lucide-react";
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
    { href: "/about", label: "About" },
    { href: "/services", label: "Services", hasDropdown: true },
    { href: "/industries", label: "Industries" },
    { href: "/sustainability", label: "Sustainability" },
    { href: "/projects", label: "Projects" },
    { href: "/careers", label: "Careers" },
    { href: "/news", label: "Insights" },
    { href: "/contact", label: "Contact" },
  ];

  return (
    <header className="sticky top-0 z-50 w-full bg-white border-b border-[#DCE3DE]">
      {/* Thin Utility Top Bar */}
      <div className="bg-[#0D261C] text-white/80 text-[11px]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2 sm:px-6 lg:px-8">
          <div className="hidden sm:flex flex-wrap items-center gap-x-5 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3 w-3 text-[#8FD16A]" />
              {settings.operating_hours}
            </span>
            <span className="hidden md:inline-flex items-center gap-1.5">
              <MapPin className="h-3 w-3 text-[#8FD16A]" />
              Crown Prince Plaza, Congo Town, Monrovia
            </span>
          </div>
          <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-3 sm:gap-4">
            {settings.phone_primary && (
              <a
                href={`tel:${settings.phone_primary.replace(/\s+/g, "")}`}
                className="inline-flex items-center gap-1.5 text-white hover:text-[#8FD16A] transition-colors"
              >
                <Phone className="h-3 w-3 text-[#8FD16A]" />
                {settings.phone_primary}
              </a>
            )}
            {Boolean(settings.customer_portal_enabled) && (
              <Link href="/portal" className="hidden sm:inline hover:text-white transition-colors">
                Client Portal
              </Link>
            )}
            <Link href="/admin" className="text-white/60 hover:text-white transition-colors">
              Staff Login
            </Link>
          </div>
        </div>
      </div>

      {/* Main Architectural Navigation */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-3.5 sm:px-6 lg:px-8">
        <Link href="/" className="shrink-0" aria-label="Ecogreen Home">
          <EcogreenLogo showSubtitle />
        </Link>

        {/* Clean Flat Editorial Nav */}
        <nav className="hidden xl:flex items-center gap-6" aria-label="Main navigation">
          {navLinks.map((link) => {
            const active =
              pathname === link.href || (link.href !== "/" && pathname.startsWith(link.href));

            if (link.hasDropdown) {
              return (
                <div
                  key={link.href}
                  className="relative py-1"
                  onMouseEnter={() => setServicesOpen(true)}
                  onMouseLeave={() => setServicesOpen(false)}
                >
                  <Link
                    href={link.href}
                    className={`inline-flex items-center gap-1 text-[13px] font-medium transition-colors pb-1 border-b-2 ${
                      active
                        ? "text-[#0D261C] border-[#176B3A] font-semibold"
                        : "text-[#425048] border-transparent hover:text-[#0D261C]"
                    }`}
                  >
                    {link.label}
                    <ChevronDown className="h-3.5 w-3.5 opacity-60" />
                  </Link>
                  {servicesOpen && (
                    <div className="absolute left-0 top-full pt-2 w-[340px]">
                      <div className="border border-[#DCE3DE] bg-white shadow-xl p-3">
                        <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#176B3A]">
                          Waste &amp; Environmental Solutions
                        </div>
                        {services.slice(0, 4).map((s) => (
                          <Link
                            key={s.slug}
                            href={`/services/${s.slug}`}
                            onClick={() => setServicesOpen(false)}
                            className="block px-2.5 py-2 text-xs font-semibold text-[#0D261C] hover:bg-[#F5F8F4] hover:text-[#176B3A] transition-colors"
                          >
                            {s.name}
                          </Link>
                        ))}
                        <div className="my-2 border-t border-[#EBF0EC]" />
                        <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#68756D]">
                          Facility &amp; Institutional Sanitation
                        </div>
                        {services.slice(4).map((s) => (
                          <Link
                            key={s.slug}
                            href={`/services/${s.slug}`}
                            onClick={() => setServicesOpen(false)}
                            className="block px-2.5 py-1.5 text-xs text-[#526058] hover:bg-[#F5F8F4] hover:text-[#0D261C] transition-colors"
                          >
                            {s.name}
                          </Link>
                        ))}
                        <div className="mt-2 pt-2 border-t border-[#EBF0EC]">
                          <Link
                            href="/corporate"
                            onClick={() => setServicesOpen(false)}
                            className="flex items-center justify-between bg-[#0D261C] px-3 py-2 text-xs font-semibold text-white hover:bg-[#176B3A] transition-colors"
                          >
                            <span>Corporate &amp; Municipal Contracts</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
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
                className={`text-[13px] font-medium transition-colors pb-1 border-b-2 ${
                  active
                    ? "text-[#0D261C] border-[#176B3A] font-semibold"
                    : "text-[#425048] border-transparent hover:text-[#0D261C]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Primary CTA */}
        <div className="hidden xl:flex items-center gap-3">
          <Link
            href="/quote"
            className="inline-flex items-center gap-1.5 bg-[#176B3A] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#0D261C] transition-colors"
          >
            <span>Request Quote</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Mobile Actions */}
        <div className="flex xl:hidden items-center gap-2">
          <Link
            href="/quote"
            className="bg-[#176B3A] px-3.5 py-2 text-xs font-semibold text-white"
          >
            Request Quote
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="inline-flex items-center justify-center border border-[#DCE3DE] p-2 text-[#0D261C]"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="xl:hidden border-t border-[#DCE3DE] bg-white max-h-[80vh] overflow-y-auto px-4 py-4 space-y-1">
          {navLinks.map((link) => (
            <div key={link.href}>
              <Link
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="block py-2.5 text-sm font-medium text-[#0D261C] border-b border-[#F0F4F1]"
              >
                {link.label}
              </Link>
              {link.hasDropdown && (
                <div className="ml-3 my-2 space-y-1 border-l-2 border-[#176B3A]/40 pl-3">
                  <p className="pt-1 text-[10px] font-bold uppercase tracking-wider text-[#176B3A]">
                    Waste &amp; Environmental Solutions
                  </p>
                  {services.slice(0, 4).map((s) => (
                    <Link
                      key={s.slug}
                      href={`/services/${s.slug}`}
                      onClick={() => setMobileOpen(false)}
                      className="block py-1.5 text-xs font-medium text-[#0D261C]"
                    >
                      {s.name}
                    </Link>
                  ))}
                  <p className="pt-2 text-[10px] font-bold uppercase tracking-wider text-[#68756D]">
                    Facility &amp; Institutional Sanitation
                  </p>
                  {services.slice(4).map((s) => (
                    <Link
                      key={s.slug}
                      href={`/services/${s.slug}`}
                      onClick={() => setMobileOpen(false)}
                      className="block py-1.5 text-xs text-[#68756D]"
                    >
                      {s.name}
                    </Link>
                  ))}
                  <Link
                    href="/corporate"
                    onClick={() => setMobileOpen(false)}
                    className="block pt-2 pb-1 text-xs font-bold text-[#176B3A]"
                  >
                    Corporate &amp; Municipal Contracts
                  </Link>
                </div>
              )}
            </div>
          ))}
          <div className="pt-4 flex flex-col gap-2">
            <Link
              href="/quote"
              onClick={() => setMobileOpen(false)}
              className="w-full bg-[#176B3A] py-3 text-center text-xs font-semibold uppercase tracking-wider text-white"
            >
              Request a Free Quote
            </Link>
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full border border-[#0D261C] py-2.5 text-center text-xs font-semibold uppercase tracking-wider text-[#0D261C]"
              >
                WhatsApp Business
              </a>
            )}
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="w-full bg-[#F5F8F4] py-2.5 text-center text-xs font-medium text-[#425048]"
            >
              Client Portal / Staff Sign In
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
