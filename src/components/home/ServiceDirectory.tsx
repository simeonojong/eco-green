"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { ServiceRecord } from "@/lib/data";

export function ServiceDirectory({ services }: { services: ServiceRecord[] }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const active = services[activeIdx] || services[0];

  if (!active) return null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
      {/* Left Sticky Visual Preview */}
      <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-5">
        <div className="overflow-hidden border border-[#DCE3DE] bg-[#0D261C]">
          <img
            src={active.image_url}
            alt={active.name}
            className="h-[300px] sm:h-[360px] w-full object-cover transition-opacity duration-300"
          />
        </div>
        <div className="space-y-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#176B3A]">
            {active.pillar}
          </p>
          <p className="text-sm leading-relaxed text-[#526058]">
            {active.short_description}
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-4">
            <Link
              href={`/services/${active.slug}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0D261C] border-b border-[#0D261C] pb-0.5 hover:text-[#176B3A] hover:border-[#176B3A]"
            >
              <span>Full Service Scope</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href={`/quote?service=${encodeURIComponent(active.name)}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#176B3A] hover:underline"
            >
              <span>Request Quotation</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Right Numbered Editorial Index */}
      <div className="lg:col-span-7 divide-y divide-[#DCE3DE] border-y border-[#DCE3DE]">
        {services.map((service, idx) => {
          const isActive = idx === activeIdx;
          return (
            <div
              key={service.slug}
              onMouseEnter={() => setActiveIdx(idx)}
              onFocus={() => setActiveIdx(idx)}
              className={`group py-5 transition-colors ${
                isActive ? "bg-[#F7F9F7] -mx-4 px-4" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className="flex items-start gap-4 text-left flex-1"
                >
                  <span
                    className={`font-mono text-xs pt-1 ${
                      isActive ? "text-[#176B3A] font-bold" : "text-[#8A9790]"
                    }`}
                  >
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3
                      className={`font-heading text-lg sm:text-xl font-bold tracking-tight transition-colors ${
                        isActive ? "text-[#0D261C]" : "text-[#25312B] group-hover:text-[#176B3A]"
                      }`}
                    >
                      {service.name}
                    </h3>
                    <p className="mt-1 text-xs text-[#68756D]">{service.pillar}</p>
                  </div>
                </button>
                <Link
                  href={`/services/${service.slug}`}
                  aria-label={`View ${service.name}`}
                  className={`mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center border transition-colors ${
                    isActive
                      ? "border-[#176B3A] bg-[#176B3A] text-white"
                      : "border-[#DCE3DE] text-[#526058] hover:border-[#0D261C] hover:text-[#0D261C]"
                  }`}
                >
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          );
        })}

        {/* Institutional Contracts Row */}
        <div className="py-5">
          <Link
            href="/corporate"
            className="flex items-center justify-between gap-4 group"
          >
            <div className="flex items-start gap-4">
              <span className="font-mono text-xs pt-1 text-[#176B3A] font-bold">08</span>
              <div>
                <h3 className="font-heading text-lg sm:text-xl font-bold text-[#176B3A] group-hover:text-[#0D261C] transition-colors">
                  Corporate, Municipal &amp; Building-Level Contracts
                </h3>
                <p className="mt-1 text-xs text-[#68756D]">
                  Long-term service agreements, multi-site waste haulage &amp; MCC District 7 Zone 1 compliance
                </p>
              </div>
            </div>
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-[#176B3A] text-[#176B3A] group-hover:bg-[#176B3A] group-hover:text-white transition-colors">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}
