import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Calendar, User } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";
import { getPublishedArticles } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "News & Insights",
  description:
    "Cleaning tips, waste management education, environmental awareness articles, and official company announcements from Ecogreen Liberia.",
};

export default function NewsPage() {
  const articles = getPublishedArticles();

  return (
    <PublicShell>
      <section className="bg-[#103D2B] text-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8FD16A]">
            Knowledge &amp; Updates
          </p>
          <h1 className="mt-2 font-heading text-4xl sm:text-5xl font-extrabold">
            News &amp; Environmental Insights
          </h1>
          <p className="mt-3 text-base text-white/80 max-w-2xl">
            Practical sanitation guidance, waste management education, and official updates from
            Ecogreen in Liberia.
          </p>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {articles.length === 0 ? (
            <div className="border border-[#DDE5DF] bg-[#F5F8F4] p-12 text-center">
              <p className="font-heading text-lg font-bold text-[#202B25]">No published articles yet</p>
              <p className="mt-2 text-sm text-[#68756D]">Check back soon for updates from our team.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {articles.map((a) => (
                <article key={a.slug} className="border border-[#DDE5DF] bg-white flex flex-col">
                  {a.featured_image && (
                    <div className="h-52 overflow-hidden border-b border-[#DDE5DF] bg-[#103D2B]">
                      <img
                        src={a.featured_image}
                        alt={a.title}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    </div>
                  )}
                  <div className="p-6 flex-1 flex flex-col">
                    {a.category_name && (
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#176B3A]">
                        {a.category_name}
                      </span>
                    )}
                    <h2 className="mt-2 font-heading text-lg font-bold text-[#202B25] leading-snug">
                      <Link href={`/news/${a.slug}`} className="hover:text-[#176B3A]">
                        {a.title}
                      </Link>
                    </h2>
                    <p className="mt-2.5 text-sm text-[#68756D] leading-relaxed flex-1">
                      {a.excerpt}
                    </p>
                    <div className="mt-5 pt-4 border-t border-[#EEF3EF] flex items-center justify-between text-xs text-[#68756D]">
                      <span className="inline-flex items-center gap-1">
                        <User className="h-3.5 w-3.5" />
                        {a.author_name}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {a.published_at ? a.published_at.slice(0, 10) : ""}
                      </span>
                    </div>
                    <Link
                      href={`/news/${a.slug}`}
                      className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#176B3A] hover:text-[#103D2B]"
                    >
                      <span>Read Article</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </PublicShell>
  );
}
