import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ShieldCheck,
  Leaf,
  Clock,
  Award,
  Users,
  CheckCircle2,
  HeartPulse,
  ClipboardCheck,
  ArrowRight,
  MapPin,
} from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";
import { getCompanySettings } from "@/lib/data";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about Ecogreen (ECO-GREEN Environmental & Waste Solutions Inc.), a Liberian-owned cleaning, facility maintenance, and waste management company established in 2023.",
};

export default function AboutPage() {
  const settings = getCompanySettings();

  const coreValues = [
    { icon: Award, title: "Professionalism", desc: "Disciplined, uniformed personnel delivering corporate-grade service every day." },
    { icon: Leaf, title: "Environmental Responsibility", desc: "Sustainable cleaning practices and compliant waste transport to approved sites." },
    { icon: Clock, title: "Reliability", desc: "Consistent, punctual schedules that businesses and households can count on." },
    { icon: ShieldCheck, title: "Integrity", desc: "Transparent quotations, honest assessments, and ethical operations." },
    { icon: Users, title: "Customer Satisfaction", desc: "Responsive account communication and solutions tailored to each property." },
    { icon: CheckCircle2, title: "Quality Excellence", desc: "Active field supervision and documented quality control inspections." },
    { icon: HeartPulse, title: "Health and Safety", desc: "Full PPE protocols, safe chemical handling, and hygienic waste containment." },
    { icon: ClipboardCheck, title: "Accountability", desc: "Traceable service records, manifests, and monthly reporting to clients and MCC." },
  ];

  return (
    <PublicShell>
      {/* Hero Banner */}
      <section className="bg-[#103D2B] text-white py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8FD16A]">
            About Ecogreen
          </p>
          <h1 className="mt-3 font-heading text-4xl sm:text-5xl font-extrabold max-w-3xl leading-tight">
            Liberian-Owned Excellence in Cleaning, Facility Care &amp; Waste Management.
          </h1>
          <p className="mt-4 text-base text-white/80 max-w-2xl leading-relaxed">
            Established in {settings.established_year}, {settings.legal_name} is dedicated to
            promoting cleanliness, environmental sustainability, and healthier communities across
            Monrovia and Liberia.
          </p>
        </div>
      </section>

      {/* Company Profile */}
      <section className="py-16 lg:py-20 bg-white border-b border-[#DDE5DF]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-7 space-y-5 text-base leading-relaxed text-[#202B25]">
              <h2 className="font-heading text-3xl font-bold text-[#103D2B]">Who We Are</h2>
              <p className="text-[#68756D]">
                Ecogreen is a Liberian-owned professional cleaning and facility management company
                dedicated to promoting cleanliness, environmental sustainability, and healthier
                communities.
              </p>
              <p className="text-[#68756D]">
                Established in 2023, Ecogreen provides janitorial services, deep cleaning, waste
                collection and disposal, building pick-up services, fumigation and vector control,
                environmental consultancy, and facility cleaning and maintenance to businesses,
                institutions, organizations, and households across Monrovia and beyond.
              </p>
              <p className="text-[#68756D]">
                Our team of trained and supervised professionals is committed to delivering
                reliable, timely, and high-quality services that meet the unique requirements of
                every client. At Ecogreen, we believe a clean environment is a healthy environment.
              </p>

              <div className="border border-[#DDE5DF] bg-[#F5F8F4] p-6 mt-6 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#176B3A]">
                  Verified Municipal Designation
                </p>
                <p className="text-sm text-[#202B25] font-medium">
                  {settings.mcc_ppp_designation}
                </p>
                <p className="text-xs text-[#68756D] flex items-center gap-1.5 pt-1">
                  <MapPin className="h-3.5 w-3.5 text-[#176B3A]" />
                  <span>Headquarters: {settings.address}</span>
                </p>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <img
                src="/images/ecogreen/field-leadership-walk.jpg"
                alt="Ecogreen leadership walking with Monrovia City Corporation (MCC) field officials"
                className="w-full h-72 border border-[#DDE5DF] object-cover object-top"
              />
              <div className="grid grid-cols-2 gap-3">
                <img
                  src="/images/ecogreen/field-city-hall-team.jpg"
                  alt="Ecogreen team at Monrovia City Hall"
                  className="w-full h-44 border border-[#DDE5DF] object-cover object-top"
                />
                <img
                  src="/images/ecogreen/flyer-afl-partner.jpg"
                  alt="ECO-GREEN partnering with the Armed Forces of Liberia"
                  className="w-full h-44 border border-[#DDE5DF] object-cover"
                />
              </div>
              <p className="text-xs text-[#68756D]">
                Ecogreen leadership &amp; field teams working alongside Monrovia City Corporation
                (MCC) and the Armed Forces of Liberia (AFL) for a cleaner, healthier Liberia.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="py-16 bg-[#F5F8F4] border-b border-[#DDE5DF]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="border-t-4 border-[#176B3A] bg-white p-8 border-x border-b border-[#DDE5DF]">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#176B3A]">
                Our Mission
              </p>
              <h3 className="mt-3 font-heading text-2xl font-bold text-[#202B25]">
                Reliable, Environmentally Friendly Service
              </h3>
              <p className="mt-4 text-sm leading-relaxed text-[#68756D]">
                To provide reliable, professional, and environmentally friendly cleaning and waste
                management services that create clean, safe, and healthy spaces for our clients.
              </p>
            </div>

            <div className="border-t-4 border-[#103D2B] bg-white p-8 border-x border-b border-[#DDE5DF]">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#103D2B]">
                Our Vision
              </p>
              <h3 className="mt-3 font-heading text-2xl font-bold text-[#202B25]">
                Liberia&apos;s Most Trusted Environmental Partner
              </h3>
              <p className="mt-4 text-sm leading-relaxed text-[#68756D]">
                To be Liberia&apos;s most trusted and leading cleaning and waste management
                company, recognized for professionalism, quality, environmental responsibility, and
                excellence.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 8 Core Values */}
      <section className="py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#176B3A]">
              Our Core Values
            </p>
            <h2 className="mt-2 font-heading text-3xl font-bold text-[#202B25]">
              Principles That Guide Every Operation
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {coreValues.map((v) => {
              const Icon = v.icon;
              return (
                <div key={v.title} className="border border-[#DDE5DF] p-6 bg-white">
                  <Icon className="h-5 w-5 text-[#176B3A]" />
                  <h3 className="mt-4 font-heading text-base font-bold text-[#202B25]">
                    {v.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#68756D] leading-relaxed">{v.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-14 border border-[#DDE5DF] bg-[#F5F8F4] p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <h3 className="font-heading text-xl font-bold text-[#202B25]">
                Ready to work with a dependable Liberian environmental partner?
              </h3>
              <p className="mt-1 text-sm text-[#68756D]">
                Request a site assessment or tailored quotation for your home, building, or
                organization.
              </p>
            </div>
            <Link
              href="/quote"
              className="inline-flex items-center gap-2 bg-[#176B3A] px-6 py-3 text-sm font-semibold text-white hover:bg-[#103D2B] shrink-0"
            >
              <span>Request a Quote</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
