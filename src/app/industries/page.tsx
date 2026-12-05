import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";
import { getIndustries } from "@/lib/data";

export const metadata: Metadata = {
  title: "Industries We Serve",
  description:
    "Discover the 12 commercial, institutional, public, healthcare, industrial, and residential sectors Ecogreen is equipped to serve across Liberia.",
};

export default function IndustriesPage() {
  const industries = getIndustries();

  return (
    <PublicShell>
      <section className="bg-[#103D2B] text-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8FD16A]">
            Sectors &amp; Capabilities
          </p>
          <h1 className="mt-2 font-heading text-4xl sm:text-5xl font-extrabold max-w-3xl">
            Industries We Serve Across Liberia
          </h1>
          <p className="mt-4 text-base text-white/80 max-w-2xl leading-relaxed">
            Ecogreen provides structured cleaning, sanitation, fumigation, environmental
            consultancy, and waste management programs adaptable to the unique compliance and
            operational demands of twelve key sectors.
          </p>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {industries.map((ind, idx) => (
              <div
                key={ind.slug}
                className="rounded-2xl border border-[#DDE5DF] bg-white p-6 flex flex-col justify-between hover:border-[#176B3A] transition-colors"
              >
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-widest text-[#65A844]">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <h2 className="mt-2 font-heading text-xl font-bold text-[#141D18]">{ind.name}</h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#68756D]">
                    {ind.description} Services we offer for this sector include{" "}
                    <span className="font-medium text-[#202B25]">{ind.service_focus}</span>.
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-14 border border-[#DDE5DF] bg-[#F5F8F4] p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <h3 className="font-heading text-xl font-bold text-[#202B25]">
                Need a sector-specific cleaning or waste proposal?
              </h3>
              <p className="mt-1 text-sm text-[#68756D]">
                Schedule an on-site assessment with our Monrovia operations team.
              </p>
            </div>
            <Link
              href="/corporate"
              className="inline-flex items-center gap-2 bg-[#176B3A] px-6 py-3 text-sm font-semibold text-white hover:bg-[#103D2B]"
            >
              <span>Request Sector Proposal</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
