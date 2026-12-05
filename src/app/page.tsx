import React from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Phone, MapPin, MessageCircle, ShieldCheck } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";
import { ServiceDirectory } from "@/components/home/ServiceDirectory";
import { WastePlanChecker } from "@/components/home/WastePlanChecker";
import { EnvironmentalManifesto } from "@/components/home/EnvironmentalManifesto";
import { FaqAccordion } from "@/components/ui/FaqAccordion";
import {
  getCompanySettings,
  getPublishedServices,
  getIndustries,
  getPublishedProjects,
  getPublishedTestimonials,
  getPublishedFaqs,
  buildWhatsAppLink,
} from "@/lib/data";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const settings = getCompanySettings();
  const services = getPublishedServices();
  const industries = getIndustries();
  const projects = getPublishedProjects();
  const testimonials = getPublishedTestimonials();
  const faqs = getPublishedFaqs();
  const whatsappUrl = buildWhatsAppLink(settings);

  const operationalStandards = [
    {
      code: "01",
      title: "MCC PPP Authorized Collector",
      desc: "Officially designated under the Monrovia City Corporation (MCC) Public-Private Partnership Framework for District 7, Zone 1, with direct municipal accountability.",
    },
    {
      code: "02",
      title: "All-Stream Waste Capability",
      desc: "Dedicated compactor trucks and PPE crews handling domestic, commercial, building-level, medical bio-hazardous, and MAPOX industrial waste streams.",
    },
    {
      code: "03",
      title: "EPA-Aligned Environmental Consultancy",
      desc: "Technical ESIA studies, Resettlement Action Plans (RAP), waste audits, air quality monitoring, and smart urban sanitation advisory.",
    },
    {
      code: "04",
      title: "Manifest-Tracked Disposal & Safety",
      desc: "Waste transported strictly to MCC-approved disposal sites with chain-of-custody records, full PPE compliance, and monthly institutional reporting.",
    },
    {
      code: "05",
      title: "Trained & Supervised Liberian Teams",
      desc: "Uniformed field crews, drivers, fumigation technicians, and sanitation supervisors operating on reliable, scheduled shifts.",
    },
    {
      code: "06",
      title: "Locked-Price Corporate & Building Agreements",
      desc: "Predictable monthly or multi-year contracts designed for commercial plazas, ministries, hospitals, NGOs, and residential estates.",
    },
  ];

  const onboardingSteps = [
    { step: "01", title: "Submit Requirements", desc: "Tell us your location, waste stream, or facility scope online or by telephone." },
    { step: "02", title: "On-Site Assessment", desc: "Our Monrovia operations team inspects your premises to size staffing, bins, and routing." },
    { step: "03", title: "Approved Quotation", desc: "Receive an official itemized PDF quotation in USD or LRD via email and your Client Portal." },
    { step: "04", title: "Supervised Execution", desc: "Scheduled collection, fumigation, consultancy, or facility care begins with routine oversight." },
  ];

  return (
    <PublicShell>
      {/* SECTION 1: FULL-BLEED BACKGROUND PHOTO HERO (enable.green style) */}
      <section className="relative min-h-[78vh] lg:min-h-[84vh] flex flex-col justify-between bg-[#091D15] text-white overflow-hidden">
        {/* Full-bleed Background Photograph */}
        <img
          src="/images/ecogreen/field-hero-mcc-launch.jpg"
          alt="Ecogreen and Monrovia City Corporation (MCC) field leadership with branded Ecogreen sanitation equipment in Monrovia, Liberia"
          className="absolute inset-0 h-full w-full object-cover object-[center_28%]"
        />
        {/* Editorial Forest Scrim for Crisp Typography Readability */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#081A13]/92 via-[#0D261C]/75 to-[#0D261C]/30"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#081A13]/85 via-transparent to-[#081A13]/30"
        />

        {/* Hero Foreground Content */}
        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 pt-24 pb-16 sm:pt-32 sm:pb-20 flex-1 flex items-center">
          <div className="max-w-2xl space-y-6">
            <div className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#8FD16A]">
              <span className="h-2 w-2 bg-[#65A844]" />
              <span>Liberian-Owned Environmental Agency • Est. {settings.established_year}</span>
            </div>

            <h1 className="font-heading text-4xl sm:text-5xl lg:text-[3.75rem] font-extrabold tracking-tight text-white leading-[1.05]">
              Waste Management &amp; Environmental Solutions for Liberia.
            </h1>

            <p className="text-base sm:text-lg leading-relaxed text-white/85 max-w-xl">
              ECO-GREEN Environmental &amp; Waste Solutions Inc. delivers integrated waste
              logistics, medical and hazardous waste handling, EPA-aligned environmental
              consultancy, vector control, and institutional sanitation across Monrovia and beyond.
            </p>

            <div className="pt-3 flex flex-wrap items-center gap-3.5">
              <a
                href="#get-started"
                className="inline-flex items-center gap-2 bg-[#65A844] px-7 py-3.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#176B3A] transition-colors"
              >
                <span>Get Started</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <Link
                href="/quote"
                className="inline-flex items-center gap-2 border border-white/50 bg-white/5 backdrop-blur-xs px-7 py-3.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-white hover:text-[#0D261C] transition-colors"
              >
                <span>Request a Quotation</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Architectural Credential Bar */}
        <div className="relative z-10 border-t border-white/15 bg-[#081A13]/75 backdrop-blur-sm">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-[#8FD16A] shrink-0" />
              <div>
                <span className="font-semibold text-white">MCC PPP Authorized</span>
                <span className="text-white/65 ml-1.5">— District 7, Zone 1</span>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <MapPin className="h-4 w-4 text-[#8FD16A] shrink-0" />
              <div>
                <span className="font-semibold text-white">Crown Prince Plaza</span>
                <span className="text-white/65 ml-1.5">— Congo Town, Monrovia</span>
              </div>
            </div>
            <div className="flex items-center gap-2.5 sm:justify-end">
              <Phone className="h-4 w-4 text-[#8FD16A] shrink-0" />
              <span className="font-semibold text-white">
                {settings.phone_primary || "+231 888 603603"}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: EDITORIAL AGENCY STATEMENT + MISSION & VISION */}
      <section className="py-20 bg-[#F7F9F7] border-b border-[#DCE3DE]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5 space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#176B3A]">
                Who We Are
              </p>
              <h2 className="font-heading text-3xl sm:text-4xl font-bold text-[#0D261C] leading-tight">
                Cleaner Spaces. Healthier Communities.
              </h2>
            </div>

            <div className="lg:col-span-7 space-y-8">
              <p className="text-base leading-relaxed text-[#425048]">
                Established in 2023, <strong>ECO-GREEN Environmental &amp; Waste Solutions Inc.</strong>{" "}
                was built to raise the standard of waste management, environmental safeguards, and
                institutional hygiene in Liberia. We combine dedicated fleet logistics, trained PPE
                field teams, and regulatory expertise to serve public institutions, commercial
                buildings, healthcare centers, NGOs, and communities.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pt-6 border-t border-[#DCE3DE]">
                <div>
                  <h3 className="font-heading text-xs font-bold uppercase tracking-[0.16em] text-[#176B3A]">
                    Our Mission
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#526058]">
                    To deliver reliable, compliant, and environmentally responsible waste
                    management, environmental consultancy, and facility sanitation solutions that
                    create safer, healthier spaces across Liberia.
                  </p>
                </div>
                <div>
                  <h3 className="font-heading text-xs font-bold uppercase tracking-[0.16em] text-[#176B3A]">
                    Our Vision
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#526058]">
                    To be Liberia&apos;s most trusted waste management and environmental solutions
                    agency, recognized for operational discipline, regulatory integrity, and smart
                    urban sanitation.
                  </p>
                </div>
              </div>

              <div>
                <Link
                  href="/about"
                  className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0D261C] border-b border-[#0D261C] pb-0.5 hover:text-[#176B3A] hover:border-[#176B3A]"
                >
                  <span>Company Profile &amp; Core Values</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: INTERACTIVE EDITORIAL SERVICE DIRECTORY (enable.green style) */}
      <section className="py-20 lg:py-24 bg-white border-b border-[#DCE3DE]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#176B3A]">
                Operational Capabilities
              </p>
              <h2 className="font-heading text-3xl sm:text-4xl font-bold text-[#0D261C]">
                Integrated Waste, Environmental &amp; Facility Services
              </h2>
            </div>
            <Link
              href="/services"
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#176B3A] hover:text-[#0D261C]"
            >
              <span>View Full 4-Pillar Catalog</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <ServiceDirectory services={services} />
        </div>
      </section>

      {/* SECTION 3B: INTERACTIVE WASTE PLAN READINESS CHECKER */}
      <section className="py-16 lg:py-20 bg-[#F7F9F7] border-b border-[#DCE3DE]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <WastePlanChecker />
        </div>
      </section>

      {/* SECTION 3C: ENVIRONMENTAL MANIFESTO BAND */}
      <EnvironmentalManifesto />

      {/* SECTION 4: VERIFIED FIELD OPERATIONS — ASYMMETRIC MAGAZINE GRID */}
      {Boolean(settings.show_projects) && projects.length > 0 && (
        <section className="py-20 lg:py-24 bg-[#0D261C] text-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div className="max-w-2xl space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8FD16A]">
                  Verified Operations &amp; Partnerships
                </p>
                <h2 className="font-heading text-3xl sm:text-4xl font-bold text-white">
                  Documented Field Work Across Monrovia
                </h2>
              </div>
              <Link
                href="/projects"
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8FD16A] hover:text-white"
              >
                <span>Explore All Operations</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Featured Lead Operation */}
              {projects[0] && (
                <article className="lg:col-span-7 border border-white/15 bg-[#123326] flex flex-col">
                  <div className="h-80 sm:h-96 overflow-hidden">
                    <img
                      src={projects[0].cover_image}
                      alt={projects[0].title}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-7 space-y-2.5 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#8FD16A]">
                        {projects[0].service_category} • {projects[0].location}
                      </p>
                      <h3 className="mt-2 font-heading text-2xl font-bold text-white">
                        {projects[0].title}
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-white/75">
                        {projects[0].summary}
                      </p>
                    </div>
                  </div>
                </article>
              )}

              {/* Supporting Verified Operations Stack */}
              <div className="lg:col-span-5 flex flex-col gap-6">
                {projects.slice(1, 4).map((p) => (
                  <article
                    key={p.slug}
                    className="grid grid-cols-12 border border-white/15 bg-[#123326] overflow-hidden flex-1"
                  >
                    <div className="col-span-5">
                      <img
                        src={p.cover_image}
                        alt={p.title}
                        className="h-full min-h-[140px] w-full object-cover"
                        loading="lazy"
                      />
                    </div>
                    <div className="col-span-7 p-4 sm:p-5 flex flex-col justify-center">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#8FD16A]">
                        {p.service_category}
                      </p>
                      <h3 className="mt-1 font-heading text-sm sm:text-base font-bold text-white leading-snug">
                        {p.title}
                      </h3>
                      <p className="mt-1.5 text-xs text-white/70 line-clamp-2">{p.summary}</p>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            {/* Real Ecogreen & MCC Field Gallery Strip */}
            <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { src: "/images/ecogreen/field-leadership-walk.jpg", caption: "Ecogreen & MCC Field Inspection" },
                { src: "/images/ecogreen/field-crew-deployment.jpg", caption: "Equipment & Crew Deployment" },
                { src: "/images/ecogreen/field-city-hall-team.jpg", caption: "Team at Monrovia City Hall" },
                { src: "/images/ecogreen/field-mcc-briefing.jpg", caption: "Joint MCC Community Briefing" },
              ].map((photo) => (
                <figure key={photo.src} className="border border-white/15 bg-[#123326] overflow-hidden">
                  <img
                    src={photo.src}
                    alt={photo.caption}
                    className="h-48 sm:h-56 w-full object-cover object-top"
                    loading="lazy"
                  />
                  <figcaption className="px-3.5 py-2.5 text-[11px] font-medium text-white/80">
                    {photo.caption}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 5: OPERATIONAL STANDARDS (Hairline Typographic Grid — Zero AI Icon Boxes) */}
      <section className="py-20 lg:py-24 bg-white border-b border-[#DCE3DE]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-4 space-y-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#176B3A]">
                Operational Standards
              </p>
              <h2 className="font-heading text-3xl font-bold text-[#0D261C] leading-tight">
                Built on Accountability, Safety &amp; Compliance.
              </h2>
              <p className="text-sm leading-relaxed text-[#526058]">
                From municipal waste routes to bio-hazardous containment and EPA-aligned
                consultancy, every assignment follows documented field protocols.
              </p>
              <div className="pt-2">
                <Link
                  href="/sustainability"
                  className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#176B3A] border-b border-[#176B3A] pb-0.5 hover:text-[#0D261C]"
                >
                  <span>Our Commitment to a Greener Liberia</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-8">
              {operationalStandards.map((item) => (
                <div key={item.code} className="border-t border-[#DCE3DE] pt-5">
                  <span className="font-mono text-xs font-bold text-[#176B3A]">{item.code}</span>
                  <h3 className="mt-2 font-heading text-base font-bold text-[#0D261C]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#526058]">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6: SECTORS STRIP */}
      <section className="py-16 bg-[#F7F9F7] border-b border-[#DCE3DE]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#176B3A]">
                Industries We Serve
              </p>
              <h2 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-[#0D261C]">
                Serving 12 Public, Commercial &amp; Industrial Sectors
              </h2>
            </div>
            <Link
              href="/industries"
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#176B3A] hover:text-[#0D261C]"
            >
              <span>View All Sector Solutions</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 border-t border-l border-[#DCE3DE]">
            {industries.map((ind) => (
              <Link
                key={ind.slug}
                href="/industries"
                className="border-r border-b border-[#DCE3DE] bg-white px-5 py-4 hover:bg-[#0D261C] hover:text-white transition-colors group"
              >
                <p className="font-heading text-sm font-semibold text-[#0D261C] group-hover:text-white">
                  {ind.name}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 7: #GET-STARTED DIRECT ONBOARDING SECTION (senaptlib.com/#get-started inspired) */}
      <section id="get-started" className="py-20 lg:py-24 bg-white border-b border-[#DCE3DE] scroll-mt-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5 space-y-6">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#176B3A]">
                  Get Started With Ecogreen
                </p>
                <h2 className="mt-2 font-heading text-3xl sm:text-4xl font-bold text-[#0D261C] leading-tight">
                  How to Start Service or Request a Proposal
                </h2>
              </div>

              <ol className="space-y-5 border-l border-[#DCE3DE] pl-5">
                {onboardingSteps.map((s) => (
                  <li key={s.step}>
                    <p className="font-heading text-sm font-bold text-[#0D261C]">
                      <span className="font-mono text-[#176B3A] mr-2">{s.step}</span>
                      {s.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#526058]">{s.desc}</p>
                  </li>
                ))}
              </ol>

              <div className="border-t border-[#DCE3DE] pt-5 space-y-2 text-xs text-[#425048]">
                <p className="flex items-center gap-2 font-semibold text-[#0D261C]">
                  <MapPin className="h-4 w-4 text-[#176B3A]" />
                  {settings.address}
                </p>
                {settings.phone_primary && (
                  <p className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-[#176B3A]" />
                    <span>{[settings.phone_primary, settings.phone_secondary].filter(Boolean).join("  /  ")}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <Link
                href="/quote"
                className="group border border-[#0D261C] bg-[#0D261C] p-7 text-white flex flex-col justify-between min-h-[210px] hover:bg-[#176B3A] hover:border-[#176B3A] transition-colors"
              >
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#8FD16A]">
                    Online Quotation
                  </p>
                  <h3 className="mt-2 font-heading text-xl font-bold">Request a Service Quote</h3>
                  <p className="mt-2 text-xs leading-relaxed text-white/75">
                    Submit your waste management, fumigation, consultancy, or sanitation scope and
                    get an instant tracking reference.
                  </p>
                </div>
                <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#8FD16A] group-hover:text-white">
                  Start Quote Request <ArrowUpRight className="h-4 w-4" />
                </span>
              </Link>

              <Link
                href="/corporate"
                className="group border border-[#DCE3DE] bg-[#F7F9F7] p-7 text-[#0D261C] flex flex-col justify-between min-h-[210px] hover:border-[#176B3A] transition-colors"
              >
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#176B3A]">
                    Institutions &amp; Plazas
                  </p>
                  <h3 className="mt-2 font-heading text-xl font-bold">
                    Corporate &amp; Building-Level Contracts
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#526058]">
                    Request a locked-price monthly or multi-year contract for commercial buildings,
                    hospitals, NGOs, or ministries.
                  </p>
                </div>
                <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#176B3A]">
                  Request Proposal <ArrowUpRight className="h-4 w-4" />
                </span>
              </Link>

              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group border border-[#DCE3DE] bg-white p-7 text-[#0D261C] flex flex-col justify-between min-h-[180px] hover:border-[#176B3A] transition-colors"
                >
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#176B3A]">
                      Direct Desk
                    </p>
                    <h3 className="mt-2 font-heading text-lg font-bold flex items-center gap-2">
                      <MessageCircle className="h-4 w-4 text-[#176B3A]" />
                      WhatsApp Operations Desk
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#526058]">
                      Message our Monrovia team directly on WhatsApp Business for quick inquiries.
                    </p>
                  </div>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#176B3A]">
                    Open WhatsApp <ArrowUpRight className="h-4 w-4" />
                  </span>
                </a>
              )}

              {Boolean(settings.customer_portal_enabled) && (
                <Link
                  href="/portal"
                  className="group border border-[#DCE3DE] bg-white p-7 text-[#0D261C] flex flex-col justify-between min-h-[180px] hover:border-[#176B3A] transition-colors"
                >
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#176B3A]">
                      Existing Clients
                    </p>
                    <h3 className="mt-2 font-heading text-lg font-bold">Client Portal Access</h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#526058]">
                      Track requests, view approved quotations, download branded PDFs, and manage
                      properties.
                    </p>
                  </div>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#176B3A]">
                    Sign In to Portal <ArrowUpRight className="h-4 w-4" />
                  </span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS — Strictly hidden until genuine verified testimonials are added */}
      {Boolean(settings.show_testimonials) && testimonials.length > 0 && (
        <section className="py-20 bg-[#F7F9F7] border-b border-[#DCE3DE]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-heading text-3xl font-bold text-[#0D261C] mb-10">Client Feedback</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {testimonials.map((t, i) => (
                <blockquote key={i} className="border border-[#DCE3DE] bg-white p-6 space-y-4">
                  <p className="text-sm leading-relaxed text-[#25312B]">&ldquo;{t.feedback}&rdquo;</p>
                  <footer className="border-t border-[#EBF0EC] pt-3">
                    <p className="font-heading text-sm font-bold text-[#0D261C]">{t.customer_name}</p>
                    {(t.position || t.organization) && (
                      <p className="text-xs text-[#68756D]">
                        {[t.position, t.organization].filter(Boolean).join(", ")}
                      </p>
                    )}
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 8: FAQ */}
      <section className="py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-4 space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#176B3A]">
                Frequently Asked Questions
              </p>
              <h2 className="font-heading text-3xl font-bold text-[#0D261C]">
                Common Inquiries
              </h2>
              <p className="text-sm leading-relaxed text-[#526058]">
                Clear answers regarding contracts, MCC compliance, medical and hazardous waste
                protocols, and site assessments.
              </p>
            </div>
            <div className="lg:col-span-8">
              <FaqAccordion items={faqs} />
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
