import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Phone,
  Sparkles,
  ShieldCheck,
  Truck,
  PackageCheck,
  Building2,
  Bug,
  Leaf,
  MapPin,
  MessageCircle,
} from "lucide-react";
import {
  HeroBinIcon,
  CrewFeatureIcon,
  MunicipalSealIcon,
  ContractDocIcon,
  EcoDisposalIcon,
  ScheduleClockIcon,
  SafetyPpeIcon,
  MultiSectorIcon,
  AuditReportIcon,
} from "@/components/brand/FeatureIcons";
import { PublicShell } from "@/components/layout/PublicShell";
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

const SERVICE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Sparkles,
  ShieldCheck,
  Truck,
  PackageCheck,
  Building2,
  Bug,
  Leaf,
};

export default function HomePage() {
  const settings = getCompanySettings();
  const services = getPublishedServices();
  const industries = getIndustries();
  const projects = getPublishedProjects();
  const testimonials = getPublishedTestimonials();
  const faqs = getPublishedFaqs();
  const whatsappUrl = buildWhatsAppLink(settings);

  const features = [
    {
      Icon: CrewFeatureIcon,
      title: "Trained & Supervised Teams",
      desc: "Uniformed, vetted Liberian professionals operating under active on-site supervision.",
    },
    {
      Icon: MunicipalSealIcon,
      title: "MCC PPP Authorized",
      desc: "Officially designated collector under the Monrovia City Corporation framework for District 7, Zone 1.",
    },
    {
      Icon: ContractDocIcon,
      title: "Tailored Contracts",
      desc: "Flexible residential, corporate, multi-site, and locked-price building-level agreements.",
    },
    {
      Icon: EcoDisposalIcon,
      title: "Responsible Disposal",
      desc: "Compliant haulage to approved sites, waste segregation, and low-toxicity vector control.",
    },
    {
      Icon: ScheduleClockIcon,
      title: "Timely & Reliable",
      desc: "Consistent daily, weekly, or scheduled pickups and janitorial shifts without interruption.",
    },
    {
      Icon: SafetyPpeIcon,
      title: "Health & Safety First",
      desc: "Full PPE standards, manifest-tracked medical waste, and strict fumigation re-entry protocols.",
    },
    {
      Icon: MultiSectorIcon,
      title: "Residential & Commercial",
      desc: "Equipped for private homes, commercial plazas, hospitals, ministries, and industrial yards.",
    },
    {
      Icon: AuditReportIcon,
      title: "Accountable Reporting",
      desc: "Transparent quotations, documented checklists, and monthly reporting for institutional clients.",
    },
  ];

  const processSteps = [
    { num: "01", title: "Contact Us", desc: "Share your cleaning, fumigation, or waste collection requirements online or by phone." },
    { num: "02", title: "Site Assessment", desc: "Our operations team inspects your property and waste streams to size the solution." },
    { num: "03", title: "Customized Proposal", desc: "Receive a clear, itemized quotation in USD or LRD tailored to your schedule." },
    { num: "04", title: "Service Delivery", desc: "Our uniformed crew executes your service plan with ongoing quality supervision." },
  ];

  return (
    <PublicShell>
      {/* HERO SECTION — Clean Centered White Editorial Layout (matching sample) */}
      <section className="bg-white pt-12 pb-16 sm:pt-16 sm:pb-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="mx-auto max-w-3xl font-heading text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight text-[#141D18] leading-[1.1]">
            Cleaner Spaces{" "}
            <span className="inline-flex align-middle -mt-1 mx-0.5">
              <HeroBinIcon className="h-10 w-10 sm:h-12 sm:w-12" />
            </span>{" "}
            for
            <br />
            Healthier Communities<span className="text-[#65A844]">.</span>
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-sm sm:text-base leading-relaxed text-[#68756D]">
            Liberia&apos;s trusted waste management and environmental solutions agency — delivering
            integrated waste logistics, medical &amp; hazardous waste handling, EPA-aligned
            environmental consultancy, vector control, and institutional sanitation across Monrovia
            and beyond.
          </p>

          {/* Dual Pill CTAs matching sample */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/quote"
              className="inline-flex items-center gap-2 rounded-full bg-[#18211C] px-6 py-3 text-sm font-semibold text-white hover:bg-[#176B3A] transition-colors"
            >
              <span>Request a Free Quote</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            {settings.phone_primary ? (
              <a
                href={`tel:${settings.phone_primary.replace(/\s+/g, "")}`}
                className="inline-flex items-center gap-2 rounded-full border border-[#CBD6CE] bg-white px-6 py-3 text-sm font-semibold text-[#18211C] hover:border-[#176B3A] hover:text-[#176B3A] transition-colors"
              >
                <Phone className="h-4 w-4 text-[#176B3A]" />
                <span>Call Now</span>
              </a>
            ) : (
              <Link
                href="/services"
                className="inline-flex items-center gap-2 rounded-full border border-[#CBD6CE] bg-white px-6 py-3 text-sm font-semibold text-[#18211C] hover:border-[#176B3A]"
              >
                <span>Explore Services</span>
              </Link>
            )}
          </div>

          {/* Large Rounded Hero Image — Real Ecogreen Fleet */}
          <div className="mt-10 overflow-hidden rounded-[1.75rem] border border-[#E3EAE5] bg-[#103D2B] shadow-[0_18px_50px_rgba(16,61,43,0.08)]">
            <img
              src="/images/ecogreen/ops-truck-medical-center.jpg"
              alt="Ecogreen Dongfeng compactor waste collection truck on active duty in Monrovia, Liberia"
              className="h-[280px] sm:h-[430px] lg:h-[500px] w-full object-cover"
            />
          </div>

          {/* Verified Credentials & Designations Strip (matching sample trust strip — 100% factual) */}
          <div className="mt-12 space-y-4">
            <p className="text-xs font-medium text-[#68756D]">
              Verified Designations &amp; Partnerships in Liberia
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs font-bold uppercase tracking-wider text-[#202B25]/65">
              <span>MCC PPP Framework • District 7, Zone 1</span>
              <span className="hidden sm:inline text-[#CBD6CE]">•</span>
              <span>ECO-GREEN &times; Armed Forces of Liberia (AFL)</span>
              <span className="hidden sm:inline text-[#CBD6CE]">•</span>
              <span>100% Liberian-Owned (Est. {settings.established_year})</span>
              <span className="hidden sm:inline text-[#CBD6CE]">•</span>
              <span>Crown Prince Plaza, Monrovia</span>
            </div>
          </div>
        </div>
      </section>

      {/* ABOUT US + MISSION & VISION — Matching Sample Editorial Split */}
      <section className="py-16 sm:py-20 bg-white border-t border-[#EEF3EF]">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#65A844]">
              About Our Company
            </p>
            <h2 className="mt-2 font-heading text-3xl sm:text-4xl font-extrabold text-[#141D18]">
              About Us<span className="text-[#65A844]">.</span>
            </h2>
            <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#68756D]">
              ECO-GREEN Environmental &amp; Waste Solutions Inc. is a 100% Liberian-owned waste
              management and environmental solutions agency dedicated to responsible waste
              logistics, regulatory environmental safeguards, public health protection, and cleaner
              communities across Monrovia and Liberia.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-8 sm:gap-12 pt-4">
            <div className="space-y-3">
              <h3 className="font-heading text-xl font-bold text-[#65A844]">
                Mission<span className="text-[#141D18]">.</span>
              </h3>
              <p className="text-sm leading-relaxed text-[#68756D]">
                To deliver <strong className="text-[#202B25]">reliable, compliant, and environmentally responsible</strong>{" "}
                waste management, environmental consultancy, and institutional sanitation solutions
                that create cleaner, safer, and healthier spaces across Liberia.
              </p>
            </div>
            <div className="space-y-3">
              <h3 className="font-heading text-xl font-bold text-[#65A844]">
                Vision<span className="text-[#141D18]">.</span>
              </h3>
              <p className="text-sm leading-relaxed text-[#68756D]">
                To be Liberia&apos;s <strong className="text-[#202B25]">leading waste management and environmental solutions agency</strong>,
                recognized for operational discipline, environmental stewardship, regulatory
                excellence, and smart urban sanitation.
              </p>
            </div>
          </div>

          <div className="mt-10 text-center">
            <Link
              href="/about"
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#176B3A] hover:text-[#103D2B]"
            >
              <span>Read Full Company Profile &amp; Core Values</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* OUR SERVICES — Signature Green + Deep Charcoal Rounded Cards (matching sample!) */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#65A844]">
              Four Pillars • Seven Core Services
            </p>
            <h2 className="mt-2 font-heading text-3xl sm:text-4xl font-extrabold text-[#141D18]">
              Our Services<span className="text-[#65A844]">.</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {services.map((service, idx) => {
              const Icon = SERVICE_ICONS[service.icon_name] || Sparkles;
              const isHighlighted = idx === 0 || idx === 1;
              return (
                <Link
                  key={service.slug}
                  href={`/services/${service.slug}`}
                  className={`group flex flex-col justify-between rounded-[1.5rem] p-7 transition-transform duration-200 hover:-translate-y-1 ${
                    isHighlighted
                      ? "bg-[#65A844] text-white"
                      : "bg-[#18211C] text-white"
                  }`}
                >
                  <div>
                    <div
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-full ${
                        isHighlighted
                          ? "bg-[#141D18] text-[#8FD16A]"
                          : "bg-white text-[#141D18]"
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <p
                      className={`mt-6 text-[10px] font-bold uppercase tracking-widest ${
                        isHighlighted ? "text-white/80" : "text-[#8FD16A]"
                      }`}
                    >
                      {service.pillar}
                    </p>
                    <h3 className="mt-1.5 font-heading text-xl font-bold leading-snug">
                      {service.name}
                    </h3>
                    <p
                      className={`mt-3 text-xs sm:text-sm leading-relaxed ${
                        isHighlighted ? "text-white/90" : "text-white/70"
                      }`}
                    >
                      {service.short_description}
                    </p>
                  </div>

                  <div className="mt-7 pt-4 border-t border-white/15 flex items-center justify-between text-xs font-semibold">
                    <span>Explore Service</span>
                    <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </Link>
              );
            })}

            {/* Corporate & Building-Level Contracts Card */}
            <Link
              href="/corporate"
              className="group flex flex-col justify-between rounded-[1.5rem] border-2 border-dashed border-[#65A844] bg-[#F5F8F4] p-7 text-[#141D18] hover:border-[#176B3A] transition-colors"
            >
              <div>
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#176B3A] text-white">
                  <Building2 className="h-5 w-5" />
                </div>
                <p className="mt-6 text-[10px] font-bold uppercase tracking-widest text-[#176B3A]">
                  Institutional &amp; Multi-Site
                </p>
                <h3 className="mt-1.5 font-heading text-xl font-bold leading-snug">
                  Corporate &amp; Building-Level Contracts
                </h3>
                <p className="mt-3 text-xs sm:text-sm leading-relaxed text-[#68756D]">
                  Daily janitorial staffing, locked-price multi-year building waste agreements, and
                  multi-location environmental management across Liberia.
                </p>
              </div>
              <div className="mt-7 pt-4 border-t border-[#DDE5DF] flex items-center justify-between text-xs font-bold text-[#176B3A]">
                <span>Request Corporate Proposal</span>
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* VERIFIED OPERATIONS GALLERY (Clean Rounded Grid — matching sample visual rhythm without fake staff profiles) */}
      {Boolean(settings.show_projects) && projects.length > 0 && (
        <section className="py-16 sm:py-20 bg-[#F5F8F4] border-y border-[#EBF0EC]">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#65A844]">
                Verified Field Operations
              </p>
              <h2 className="mt-2 font-heading text-3xl sm:text-4xl font-extrabold text-[#141D18]">
                Our Work in Action<span className="text-[#65A844]">.</span>
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {projects.slice(0, 4).map((project) => (
                <article
                  key={project.slug}
                  className="overflow-hidden rounded-2xl border border-[#DDE5DF] bg-white flex flex-col"
                >
                  <div className="h-56 overflow-hidden bg-[#103D2B]">
                    <img
                      src={project.cover_image}
                      alt={project.title}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-4 flex-1 flex flex-col">
                    <h3 className="font-heading text-sm font-bold text-[#141D18] leading-snug">
                      {project.title}
                    </h3>
                    <p className="mt-1 text-[11px] font-medium text-[#176B3A]">
                      {project.service_category}
                    </p>
                    <p className="mt-2 text-xs text-[#68756D] leading-relaxed flex-1">
                      {project.summary}
                    </p>
                  </div>
                </article>
              ))}
            </div>

            <div className="mt-8 text-center">
              <Link
                href="/projects"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#CBD6CE] bg-white px-5 py-2.5 text-xs font-semibold text-[#141D18] hover:border-[#176B3A] hover:text-[#176B3A]"
              >
                <span>View Full Verified Portfolio</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* OUR FEATURES / WHY CHOOSE ECOGREEN — Matching Sample Centered 4-Col Minimal Icon Grid */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#65A844]">
              Why Choose Ecogreen
            </p>
            <h2 className="mt-2 font-heading text-3xl sm:text-4xl font-extrabold text-[#141D18]">
              Our Features<span className="text-[#65A844]">.</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10">
            {features.map((f) => {
              const IconComp = f.Icon;
              return (
                <div key={f.title} className="text-center px-2">
                  <div className="mx-auto flex justify-center">
                    <IconComp />
                  </div>
                  <h3 className="mt-4 font-heading text-sm font-bold text-[#141D18]">
                    {f.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#68756D]">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* HOW WE WORK & INDUSTRIES WE SERVE */}
      <section className="py-16 sm:py-20 bg-[#F5F8F4] border-y border-[#EBF0EC]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-16">
          {/* 4-Stage Process */}
          <div>
            <div className="text-center max-w-2xl mx-auto mb-10">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#65A844]">
                Simple Onboarding
              </p>
              <h2 className="mt-2 font-heading text-3xl font-extrabold text-[#141D18]">
                How We Work<span className="text-[#65A844]">.</span>
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {processSteps.map((step) => (
                <div key={step.num} className="rounded-2xl border border-[#DDE5DF] bg-white p-6">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#65A844]/15 font-heading text-xs font-extrabold text-[#176B3A]">
                    {step.num}
                  </span>
                  <h3 className="mt-4 font-heading text-base font-bold text-[#141D18]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#68756D]">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* 12 Industries Pill Cloud */}
          <div>
            <div className="text-center max-w-2xl mx-auto mb-8">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#65A844]">
                Sectors We Are Equipped To Serve
              </p>
              <h2 className="mt-2 font-heading text-3xl font-extrabold text-[#141D18]">
                Industries We Serve<span className="text-[#65A844]">.</span>
              </h2>
            </div>
            <div className="flex flex-wrap justify-center gap-2.5">
              {industries.map((ind) => (
                <Link
                  key={ind.slug}
                  href="/industries"
                  className="rounded-full border border-[#DDE5DF] bg-white px-4 py-2 text-xs font-semibold text-[#202B25] hover:border-[#176B3A] hover:text-[#176B3A] transition-colors"
                >
                  {ind.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ENVIRONMENTAL COMMITMENT BAND */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-[2rem] bg-[#141D18] text-white p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#8FD16A]">
                Environmental Commitment
              </p>
              <h2 className="font-heading text-3xl sm:text-4xl font-extrabold leading-tight">
                A Cleaner Today. A Greener Tomorrow<span className="text-[#65A844]">.</span>
              </h2>
              <p className="text-sm leading-relaxed text-white/75">
                Every Ecogreen operation prioritizes approved waste disposal, point-of-generation
                segregation, full PPE protection, and EPA-aligned environmental practices across
                Liberia.
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <Link
                  href="/sustainability"
                  className="inline-flex items-center gap-2 rounded-full bg-[#65A844] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#176B3A]"
                >
                  <span>Our Commitment to a Greener Liberia</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-white/25 px-5 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-[#8FD16A]" />
                    <span>WhatsApp Us</span>
                  </a>
                )}
              </div>
            </div>
            <div className="lg:col-span-5 grid grid-cols-2 gap-3">
              <img
                src="/images/ecogreen/ops-medical-waste.jpg"
                alt="Ecogreen PPE medical waste team"
                className="h-44 w-full rounded-2xl object-cover"
                loading="lazy"
              />
              <img
                src="/images/ecogreen/ops-fumigation-container.jpg"
                alt="Ecogreen container fumigation technician"
                className="h-44 w-full rounded-2xl object-cover"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </section>

      {/* CLIENT TESTIMONIALS — Strictly hidden until genuine verified testimonials are added */}
      {Boolean(settings.show_testimonials) && testimonials.length > 0 && (
        <section className="py-16 bg-[#F5F8F4] border-t border-[#EBF0EC]">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-10">
              <h2 className="font-heading text-3xl font-extrabold text-[#141D18]">
                Client Testimonials<span className="text-[#65A844]">.</span>
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {testimonials.map((t, i) => (
                <blockquote key={i} className="rounded-2xl border border-[#DDE5DF] bg-white p-6 space-y-4">
                  <p className="text-sm leading-relaxed text-[#202B25]">&ldquo;{t.feedback}&rdquo;</p>
                  <footer className="border-t border-[#EEF3EF] pt-3">
                    <p className="font-heading text-sm font-bold text-[#141D18]">{t.customer_name}</p>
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

      {/* FAQ SECTION */}
      <section className="py-16 bg-white border-t border-[#EEF3EF]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-4 space-y-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#65A844]">
                Questions &amp; Answers
              </p>
              <h2 className="font-heading text-3xl font-extrabold text-[#141D18]">
                Frequently Asked Questions<span className="text-[#65A844]">.</span>
              </h2>
              <p className="text-sm text-[#68756D]">
                Let us take care of your environment. Whether you need a one-time deep clean or a
                long-term facility contract, we are ready to help.
              </p>
              <div className="pt-2 space-y-2 text-xs text-[#202B25]">
                <p className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#176B3A]" />
                  <span>Crown Prince Plaza, Congo Town, Monrovia</span>
                </p>
                {settings.phone_primary && (
                  <p className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-[#176B3A]" />
                    <span>{settings.phone_primary}</span>
                  </p>
                )}
              </div>
              <div className="pt-2">
                <Link
                  href="/quote"
                  className="inline-flex items-center gap-2 rounded-full bg-[#18211C] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#176B3A]"
                >
                  <span>Request a Quote</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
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
