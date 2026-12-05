import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Clock,
  Leaf,
  ClipboardCheck,
  Users,
  Building2,
  Award,
  PhoneCall,
  MapPin,
  Briefcase,
  Landmark,
  Globe,
  HeartPulse,
  GraduationCap,
  Hotel,
  Home,
  ShoppingBag,
  HardHat,
  Factory,
  MessageCircle,
} from "lucide-react";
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

const INDUSTRY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Briefcase,
  Landmark,
  Globe,
  HeartPulse,
  GraduationCap,
  Hotel,
  Home,
  ShoppingBag,
  Building2,
  HardHat,
  Users,
  Factory,
};

export default function HomePage() {
  const settings = getCompanySettings();
  const services = getPublishedServices();
  const industries = getIndustries();
  const projects = getPublishedProjects();
  const testimonials = getPublishedTestimonials();
  const faqs = getPublishedFaqs();
  const whatsappUrl = buildWhatsAppLink(settings);

  const whyChoose = [
    {
      icon: Users,
      title: "Trained & Supervised Professionals",
      desc: "Uniformed, vetted field teams operating under active on-site quality supervision.",
    },
    {
      icon: Clock,
      title: "Reliable & Timely Service Delivery",
      desc: "Scheduled janitorial, deep cleaning, and 7-day waste routes executed without interruption.",
    },
    {
      icon: Leaf,
      title: "Environmentally Responsible Practices",
      desc: "Compliant disposal at MCC-approved sites, waste segregation, and low-toxicity treatments.",
    },
    {
      icon: ClipboardCheck,
      title: "Customized Service Solutions",
      desc: "Tailored residential, corporate, building-level, and institutional agreements.",
    },
    {
      icon: ShieldCheck,
      title: "Commitment to Health & Safety",
      desc: "Strict PPE standards, safe fumigation re-entry protocols, and bio-hazard containment.",
    },
    {
      icon: Building2,
      title: "Residential & Commercial Capabilities",
      desc: "Equipped for private homes, corporate plazas, hospitals, ministries, and industrial yards.",
    },
    {
      icon: Award,
      title: "Customer-Focused Operations",
      desc: "Transparent quotations, responsive communication, and dedicated account oversight.",
    },
    {
      icon: CheckCircle2,
      title: "Professional Quality Control",
      desc: "Documented service checklists, chain-of-custody records, and monthly client reporting.",
    },
  ];

  const processSteps = [
    {
      num: "01",
      title: "Contact Us",
      desc: "Tell us about your cleaning, facility maintenance, fumigation, or waste management requirements.",
    },
    {
      num: "02",
      title: "Site Assessment",
      desc: "Our operations team evaluates your property, waste streams, and scheduling needs on-site.",
    },
    {
      num: "03",
      title: "Customized Proposal",
      desc: "We prepare a clear, itemized quotation and suitable service plan in USD or LRD.",
    },
    {
      num: "04",
      title: "Service Delivery",
      desc: "Our uniformed team delivers the agreed services with professional supervision and quality audits.",
    },
  ];

  return (
    <PublicShell>
      {/* Section 3: Hero Section */}
      <section className="relative bg-[#103D2B] text-white overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center py-16 lg:py-24">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 border border-white/20 bg-white/5 px-3.5 py-1.5 text-xs font-medium tracking-wide text-[#8FD16A]">
                <span>100% LIBERIAN-OWNED</span>
                <span className="text-white/30">•</span>
                <span>ESTABLISHED {settings.established_year}</span>
                <span className="text-white/30">•</span>
                <span>MONROVIA, LIBERIA</span>
              </div>

              <h1 className="font-heading text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold leading-[1.08] tracking-tight text-white">
                {settings.slogan}
              </h1>

              <p className="text-base sm:text-lg leading-relaxed text-white/80 max-w-xl">
                Professional cleaning, facility maintenance, environmental consultancy, and
                sustainable waste management solutions for homes, businesses, and institutions
                across Liberia.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  href="/quote"
                  className="inline-flex items-center gap-2 bg-[#65A844] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#176B3A] transition-colors"
                >
                  <span>Request a Free Quote</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/services"
                  className="inline-flex items-center gap-2 border border-white/30 bg-transparent px-6 py-3.5 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
                >
                  <span>Explore Our Services</span>
                </Link>
              </div>

              {settings.mcc_ppp_designation && (
                <div className="pt-4 border-t border-white/15 flex items-start gap-3 text-xs text-white/75">
                  <ShieldCheck className="h-4 w-4 text-[#8FD16A] shrink-0 mt-0.5" />
                  <span>{settings.mcc_ppp_designation}</span>
                </div>
              )}
            </div>

            <div className="lg:col-span-6">
              <div className="relative border border-white/15 bg-[#0C2F21]">
                <img
                  src="/images/ecogreen/ops-truck-medical-center.jpg"
                  alt="Ecogreen compactor waste collection truck during active service in Monrovia, Liberia"
                  className="w-full h-[360px] sm:h-[440px] object-cover"
                />
                <div className="bg-[#0B2A1E]/95 border-t border-white/15 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#8FD16A]">
                      Active Field Operations
                    </p>
                    <p className="text-sm text-white/90">
                      Dedicated fleet &amp; supervised sanitation crews across Monrovia
                    </p>
                  </div>
                  <Link
                    href="/corporate"
                    className="text-xs font-semibold text-[#8FD16A] hover:text-white inline-flex items-center gap-1"
                  >
                    <span>Corporate Contracts</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Company Introduction */}
      <section className="py-20 lg:py-24 bg-white border-b border-[#DDE5DF]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#176B3A]">
                About Ecogreen
              </p>
              <h2 className="font-heading text-3xl sm:text-4xl font-bold text-[#202B25] leading-tight">
                More Than Cleaning. A Commitment to Better Environments.
              </h2>
              <p className="text-base leading-relaxed text-[#68756D]">
                Ecogreen provides professional cleaning and environmental management solutions
                designed to improve the spaces where people live, work, and do business. Our
                trained team combines reliability, quality service, and environmental
                responsibility to deliver solutions tailored to every client&apos;s needs.
              </p>
              <p className="text-sm leading-relaxed text-[#68756D]">
                Headquartered at Crown Prince Plaza in Congo Town, Monrovia, ECO-GREEN
                Environmental &amp; Waste Solutions Inc. serves households, corporate offices,
                healthcare centers, schools, NGOs, and government institutions across Liberia.
              </p>

              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="border-l-2 border-[#176B3A] pl-4">
                  <p className="font-heading text-lg font-bold text-[#103D2B]">4 Pillars</p>
                  <p className="text-xs text-[#68756D]">Waste, Facility Care, Consultancy &amp; Smart Sanitation</p>
                </div>
                <div className="border-l-2 border-[#65A844] pl-4">
                  <p className="font-heading text-lg font-bold text-[#103D2B]">MCC PPP</p>
                  <p className="text-xs text-[#68756D]">Authorized Collector — District 7, Zone 1</p>
                </div>
              </div>

              <div className="pt-2">
                <Link
                  href="/about"
                  className="inline-flex items-center gap-2 border border-[#176B3A] px-5 py-3 text-sm font-semibold text-[#176B3A] hover:bg-[#176B3A] hover:text-white transition-colors"
                >
                  <span>Read More About Us</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 grid grid-cols-2 gap-4">
              <div className="border border-[#DDE5DF] overflow-hidden">
                <img
                  src="/images/ecogreen/ops-truck-crew.jpg"
                  alt="Ecogreen waste management truck and field crew"
                  className="h-64 w-full object-cover"
                  loading="lazy"
                />
              </div>
              <div className="border border-[#DDE5DF] overflow-hidden mt-8">
                <img
                  src="/images/ecogreen/ops-fumigation-container.jpg"
                  alt="Ecogreen PPE technician performing commercial container fumigation"
                  className="h-64 w-full object-cover"
                  loading="lazy"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: Our Services (7 Core Services) */}
      <section className="py-20 lg:py-24 bg-[#F5F8F4] border-b border-[#DDE5DF]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#176B3A]">
                Our Core Services
              </p>
              <h2 className="font-heading text-3xl sm:text-4xl font-bold text-[#202B25]">
                Comprehensive Cleaning, Facility &amp; Environmental Solutions
              </h2>
            </div>
            <Link
              href="/services"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#176B3A] hover:text-[#103D2B]"
            >
              <span>View Full Service Catalog</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.map((service) => (
              <article
                key={service.slug}
                className="group flex flex-col border border-[#DDE5DF] bg-white hover:border-[#176B3A] transition-colors"
              >
                <div className="h-52 w-full overflow-hidden border-b border-[#DDE5DF] bg-[#103D2B]">
                  <img
                    src={service.image_url}
                    alt={service.name}
                    className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    loading="lazy"
                  />
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#65A844]">
                    {service.pillar}
                  </p>
                  <h3 className="mt-2 font-heading text-lg font-bold text-[#202B25]">
                    {service.name}
                  </h3>
                  <p className="mt-2.5 flex-1 text-sm leading-relaxed text-[#68756D]">
                    {service.short_description}
                  </p>
                  <div className="mt-5 pt-4 border-t border-[#EEF3EF] flex items-center justify-between">
                    <Link
                      href={`/services/${service.slug}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#176B3A] hover:text-[#103D2B]"
                    >
                      <span>Service Details</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href={`/quote?service=${encodeURIComponent(service.name)}`}
                      className="text-xs font-medium text-[#68756D] hover:text-[#176B3A]"
                    >
                      Get Quote
                    </Link>
                  </div>
                </div>
              </article>
            ))}

            {/* Corporate Contract Card */}
            <article className="flex flex-col justify-between border border-[#103D2B] bg-[#103D2B] p-6 text-white">
              <div className="space-y-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8FD16A]">
                  Institutional &amp; Multi-Site
                </p>
                <h3 className="font-heading text-2xl font-bold">
                  Corporate &amp; Building-Level Contracts
                </h3>
                <p className="text-sm leading-relaxed text-white/80">
                  Looking for daily janitorial staffing, unified commercial building waste
                  collection, or annual facility maintenance across multiple locations?
                </p>
              </div>
              <div className="mt-8 space-y-3">
                <Link
                  href="/corporate"
                  className="inline-flex w-full items-center justify-center gap-2 bg-[#65A844] px-5 py-3 text-sm font-semibold text-white hover:bg-[#176B3A] transition-colors"
                >
                  <span>Request Corporate Proposal</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Section 6: Why Choose Ecogreen? */}
      <section className="py-20 lg:py-24 bg-white border-b border-[#DDE5DF]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-3 mb-12">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#176B3A]">
              Why Choose Ecogreen
            </p>
            <h2 className="font-heading text-3xl sm:text-4xl font-bold text-[#202B25]">
              Operational Discipline You Can Measure
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {whyChoose.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="border border-[#DDE5DF] bg-white p-6">
                  <div className="inline-flex h-10 w-10 items-center justify-center bg-[#F5F8F4] text-[#176B3A] border border-[#DDE5DF]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-heading text-base font-bold text-[#202B25]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#68756D]">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 7: Industries We Serve */}
      <section className="py-20 lg:py-24 bg-[#F5F8F4] border-b border-[#DDE5DF]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#176B3A]">
                Industries We Serve
              </p>
              <h2 className="font-heading text-3xl sm:text-4xl font-bold text-[#202B25]">
                Tailored Solutions Across 12 Sectors
              </h2>
              <p className="text-sm text-[#68756D]">
                Ecogreen designs compliant cleaning, sanitation, and waste management programs
                equipped to serve commercial, institutional, public, and residential sectors.
              </p>
            </div>
            <Link
              href="/industries"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#176B3A] hover:text-[#103D2B]"
            >
              <span>Explore All Sectors</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {industries.map((ind) => {
              const Icon = INDUSTRY_ICONS[ind.icon_name] || Building2;
              return (
                <div
                  key={ind.slug}
                  className="border border-[#DDE5DF] bg-white p-5 hover:border-[#176B3A] transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Icon className="h-5 w-5 text-[#176B3A] shrink-0" />
                    <h3 className="font-heading text-sm font-bold text-[#202B25]">{ind.name}</h3>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#68756D]">
                    {ind.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 8: How We Work */}
      <section className="py-20 lg:py-24 bg-white border-b border-[#DDE5DF]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-3 mb-12">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#176B3A]">
              How We Work
            </p>
            <h2 className="font-heading text-3xl sm:text-4xl font-bold text-[#202B25]">
              A Clear, Four-Stage Service Process
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {processSteps.map((step) => (
              <div key={step.num} className="border-t-2 border-[#176B3A] bg-[#F5F8F4] p-6">
                <span className="font-heading text-3xl font-extrabold text-[#176B3A]/25">
                  {step.num}
                </span>
                <h3 className="mt-2 font-heading text-lg font-bold text-[#202B25]">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#68756D]">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 9: Environmental Commitment */}
      <section className="py-20 lg:py-24 bg-[#103D2B] text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8FD16A]">
                Environmental Commitment
              </p>
              <h2 className="font-heading text-3xl sm:text-4xl font-bold leading-tight">
                A Cleaner Today. A Greener Tomorrow.
              </h2>
              <p className="text-base leading-relaxed text-white/80">
                Environmental stewardship is at the core of our name and our operations. Ecogreen
                is committed to responsible waste handling, authorized disposal, workplace hygiene,
                waste segregation awareness, and environmentally conscious cleaning practices across
                Liberia.
              </p>
              <ul className="space-y-2.5 text-sm text-white/85 pt-2">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#8FD16A] shrink-0" />
                  <span>Transport strictly to MCC-approved disposal facilities</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#8FD16A] shrink-0" />
                  <span>Point-of-generation segregation for general, medical, and hazardous waste</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#8FD16A] shrink-0" />
                  <span>Low-toxicity vector control and full PPE protection for every team member</span>
                </li>
              </ul>
              <div className="pt-3">
                <Link
                  href="/sustainability"
                  className="inline-flex items-center gap-2 bg-[#65A844] px-5 py-3 text-sm font-semibold text-white hover:bg-[#176B3A] transition-colors"
                >
                  <span>Our Commitment to a Greener Liberia</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 grid grid-cols-2 gap-4">
              <img
                src="/images/ecogreen/ops-medical-waste.jpg"
                alt="Ecogreen medical waste PPE specialists"
                className="h-64 w-full object-cover border border-white/15"
                loading="lazy"
              />
              <img
                src="/images/ecogreen/ops-hazardous-waste.jpg"
                alt="Ecogreen industrial waste handling operation"
                className="h-64 w-full object-cover border border-white/15"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 10: Projects and Service Portfolio (Verified Only) */}
      {Boolean(settings.show_projects) && projects.length > 0 && (
        <section className="py-20 lg:py-24 bg-white border-b border-[#DDE5DF]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div className="max-w-2xl space-y-3">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#176B3A]">
                  Verified Operations &amp; Partnerships
                </p>
                <h2 className="font-heading text-3xl sm:text-4xl font-bold text-[#202B25]">
                  Our Work in Action Across Monrovia
                </h2>
              </div>
              <Link
                href="/projects"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#176B3A] hover:text-[#103D2B]"
              >
                <span>View Portfolio</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {projects.slice(0, 4).map((project) => (
                <article key={project.slug} className="border border-[#DDE5DF] bg-[#F5F8F4] flex flex-col">
                  <div className="h-64 overflow-hidden border-b border-[#DDE5DF] bg-[#103D2B]">
                    <img
                      src={project.cover_image}
                      alt={project.title}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#68756D]">
                      <span className="font-semibold text-[#176B3A]">{project.service_category}</span>
                      <span>•</span>
                      <span>{project.location}</span>
                    </div>
                    <h3 className="mt-2 font-heading text-xl font-bold text-[#202B25]">
                      {project.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#68756D] flex-1">
                      {project.summary}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Section 11: Client Testimonials — Strictly hidden until genuine verified testimonials are added */}
      {Boolean(settings.show_testimonials) && testimonials.length > 0 && (
        <section className="py-20 bg-[#F5F8F4] border-b border-[#DDE5DF]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl space-y-3 mb-12">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#176B3A]">
                Client Feedback
              </p>
              <h2 className="font-heading text-3xl font-bold text-[#202B25]">
                What Our Clients Say
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {testimonials.map((t, i) => (
                <blockquote key={i} className="border border-[#DDE5DF] bg-white p-6 space-y-4">
                  <p className="text-sm leading-relaxed text-[#202B25]">&ldquo;{t.feedback}&rdquo;</p>
                  <footer className="border-t border-[#EEF3EF] pt-4">
                    <p className="font-heading text-sm font-bold text-[#103D2B]">{t.customer_name}</p>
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

      {/* Section 12: Request a Quote CTA Band */}
      <section className="py-20 bg-[#176B3A] text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-3">
              <h2 className="font-heading text-3xl sm:text-4xl font-bold">
                Let Us Take Care of Your Environment.
              </h2>
              <p className="text-base text-white/85 max-w-2xl">
                Whether you require a one-time cleaning service, container fumigation, or a
                long-term facility and waste management solution, Ecogreen is ready to discuss your
                needs.
              </p>
            </div>
            <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
              <Link
                href="/quote"
                className="inline-flex items-center gap-2 bg-white px-6 py-3.5 text-sm font-bold text-[#103D2B] hover:bg-[#F5F8F4] transition-colors"
              >
                <span>Request a Free Quote</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border border-white/40 px-5 py-3.5 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>WhatsApp Us</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Section 13: Frequently Asked Questions */}
      <section className="py-20 lg:py-24 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-4 space-y-4">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#176B3A]">
                Frequently Asked Questions
              </p>
              <h2 className="font-heading text-3xl font-bold text-[#202B25]">
                Answers to Common Questions
              </h2>
              <p className="text-sm leading-relaxed text-[#68756D]">
                Need more specific guidance about contracts, site assessments, or specialized waste
                streams? Contact our Monrovia office directly.
              </p>
              <div className="pt-2 space-y-2 text-sm text-[#202B25]">
                <p className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#176B3A]" />
                  <span>Crown Prince Plaza, Congo Town</span>
                </p>
                {settings.phone_primary && (
                  <p className="flex items-center gap-2">
                    <PhoneCall className="h-4 w-4 text-[#176B3A]" />
                    <span>{settings.phone_primary}</span>
                  </p>
                )}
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
