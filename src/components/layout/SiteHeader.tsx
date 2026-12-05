"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Phone,
  Menu,
  X,
  ChevronDown,
  ArrowRight,
  LogIn,
  Clock,
  MapPin,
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
    { href: "/services", label: "Services", hasDropdown: true },
    { href: "/industries", label: "Industries" },
    { href: "/sustainability", label: "Sustainability" },
    { href: "/projects", label: "Projects" },
    { href: "/careers", label: "Careers" },
    { href: "/news", label: "Insights" },
    { href: "/contact", label: "Contact" },
  ];

  return (
    <header className="sticky top-0 z-50 w-full bg-white/95 backdrop-blur-md border-b border-[#EBF0EC]">
      {/* Subtle verified info strip */}
      <div className="bg-[#F5F8F4] border-b border-[#EBF0EC] text-[11px] text-[#68756D]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-1.5 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3 text-[#176B3A]" />
              {settings.operating_hours}
            </span>
            <span className="hidden md:inline-flex items-center gap-1">
              <MapPin className="h-3 w-3 text-[#176B3A]" />
              Crown Prince Plaza, Congo Town, Monrovia
            </span>
          </div>
          <div className="flex items-center gap-4">
            {settings.phone_primary && (
              <a
                href={`tel:${settings.phone_primary.replace(/\s+/g, "")}`}
                className="inline-flex items-center gap-1 font-medium text-[#202B25] hover:text-[#176B3A]"
              >
                <Phone className="h-3 w-3 text-[#176B3A]" />
                {settings.phone_primary}
              </a>
            )}
            <Link href="/corporate" className="hidden sm:inline hover:text-[#176B3A] font-medium">
              Corporate Contracts
            </Link>
            <Link href="/admin" className="hover:text-[#176B3A]">
              Staff
            </Link>
          </div>
        </div>
      </div>

      {/* Main Pill Navbar */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <Link href="/" className="shrink-0" aria-label="Ecogreen Home">
          <EcogreenLogo />
        </Link>

        {/* Centered Floating Pill Nav (matching sample aesthetic) */}
        <nav
          className="hidden xl:flex items-center gap-0.5 rounded-full border border-[#DDE5DF] bg-white px-2 py-1.5 shadow-[0_2px_10px_rgba(16,61,43,0.04)]"
          aria-label="Main navigation"
        >
          {navLinks.map((link) => {
            const active =
              pathname === link.href || (link.href !== "/" && pathname.startsWith(link.href));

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
                    className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? "bg-[#65A844] text-white"
                        : "text-[#202B25] hover:bg-[#F5F8F4] hover:text-[#176B3A]"
                    }`}
                  >
                    {link.label}
                    <ChevronDown className="h-3 w-3 opacity-75" />
                  </Link>
                  {servicesOpen && (
                    <div className="absolute left-0 top-full pt-2 w-88">
                      <div className="rounded-2xl border border-[#DDE5DF] bg-white shadow-xl p-2.5">
                        <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#176B3A]">
                          Waste &amp; Environmental Solutions
                        </div>
                        {services.slice(0, 4).map((s) => (
                          <Link
                            key={s.slug}
                            href={`/services/${s.slug}`}
                            onClick={() => setServicesOpen(false)}
                            className="block rounded-xl px-3 py-2 text-xs font-semibold text-[#141D18] hover:bg-[#F5F8F4] hover:text-[#176B3A] transition-colors"
                          >
                            {s.name}
                          </Link>
                        ))}
                        <div className="my-1.5 border-t border-[#EEF3EF]" />
                        <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#68756D]">
                          Facility &amp; Institutional Sanitation
                        </div>
                        {services.slice(4).map((s) => (
                          <Link
                            key={s.slug}
                            href={`/services/${s.slug}`}
                            onClick={() => setServicesOpen(false)}
                            className="block rounded-xl px-3 py-1.5 text-xs font-medium text-[#68756D] hover:bg-[#F5F8F4] hover:text-[#176B3A] transition-colors"
                          >
                            {s.name}
                          </Link>
                        ))}
                        <div className="my-1.5 border-t border-[#EEF3EF]" />
                        <Link
                          href="/corporate"
                          onClick={() => setServicesOpen(false)}
                          className="flex items-center justify-between rounded-xl bg-[#F5F8F4] px-3 py-2 text-xs font-bold text-[#176B3A] hover:bg-[#176B3A] hover:text-white transition-colors"
                        >
                          <span>Corporate &amp; Municipal Contracts</span>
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
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[#65A844] text-white"
                    : "text-[#202B25] hover:bg-[#F5F8F4] hover:text-[#176B3A]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Pill Actions */}
        <div className="hidden xl:flex items-center gap-2.5">
          <Link
            href="/quote"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#176B3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#103D2B] transition-colors"
          >
            <span>Request Quote</span>
          </Link>
          {Boolean(settings.customer_portal_enabled) && (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#18211C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2B3831] transition-colors"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Log In</span>
            </Link>
          )}
        </div>

        {/* Mobile Actions */}
        <div className="flex xl:hidden items-center gap-2">
          <Link
            href="/quote"
            className="rounded-full bg-[#18211C] px-3.5 py-2 text-xs font-semibold text-white"
          >
            Request Quote
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="inline-flex items-center justify-center rounded-full border border-[#DDE5DF] p-2 text-[#202B25]"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="xl:hidden border-t border-[#DDE5DF] bg-white max-h-[80vh] overflow-y-auto px-4 py-4 space-y-1">
          {navLinks.map((link) => (
            <div key={link.href}>
              <Link
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="block rounded-xl px-3 py-2.5 text-sm font-medium text-[#202B25] hover:bg-[#F5F8F4] hover:text-[#176B3A]"
              >
                {link.label}
              </Link>
              {link.hasDropdown && (
                <div className="ml-3 mb-2 space-y-1 border-l-2 border-[#65A844]/40 pl-3">
                  <p className="pt-1 text-[10px] font-bold uppercase tracking-wider text-[#176B3A]">
                    Waste &amp; Environmental Solutions
                  </p>
                  {services.slice(0, 4).map((s) => (
                    <Link
                      key={s.slug}
                      href={`/services/${s.slug}`}
                      onClick={() => setMobileOpen(false)}
                      className="block py-1.5 text-xs font-medium text-[#141D18] hover:text-[#176B3A]"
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
                      className="block py-1.5 text-xs text-[#68756D] hover:text-[#176B3A]"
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
          <div className="pt-3 flex flex-col gap-2">
            <Link
              href="/quote"
              onClick={() => setMobileOpen(false)}
              className="w-full rounded-full bg-[#18211C] py-3 text-center text-sm font-semibold text-white"
            >
              Request a Free Quote
            </Link>
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full rounded-full border border-[#176B3A] py-2.5 text-center text-sm font-semibold text-[#176B3A]"
              >
                WhatsApp Business
              </a>
            )}
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="w-full rounded-full bg-[#F5F8F4] py-2.5 text-center text-xs font-semibold text-[#202B25]"
            >
              Client Portal / Staff Sign In
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
