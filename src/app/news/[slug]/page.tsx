import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, User } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";
import { getArticleBySlug } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  if (!article) return { title: "Article Not Found" };
  return {
    title: article.title,
    description: article.meta_description || article.excerpt,
  };
}

export default async function ArticleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  if (!article) notFound();

  return (
    <PublicShell>
      <article className="py-14 bg-white">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/news"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#176B3A] hover:text-[#103D2B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to News &amp; Insights</span>
          </Link>

          <div className="mt-6 space-y-4">
            {article.category_name && (
              <span className="inline-block bg-[#F5F8F4] border border-[#DDE5DF] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#176B3A]">
                {article.category_name}
              </span>
            )}
            <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-[#202B25] leading-tight">
              {article.title}
            </h1>
            <div className="flex flex-wrap items-center gap-5 text-xs text-[#68756D] pb-4 border-b border-[#DDE5DF]">
              <span className="inline-flex items-center gap-1.5">
                <User className="h-3.5 w-3.5 text-[#176B3A]" />
                {article.author_name}
              </span>
              {article.published_at && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#176B3A]" />
                  {article.published_at.slice(0, 10)}
                </span>
              )}
            </div>
          </div>

          {article.featured_image && (
            <div className="my-8 border border-[#DDE5DF] overflow-hidden">
              <img
                src={article.featured_image}
                alt={article.title}
                className="w-full max-h-[420px] object-cover"
              />
            </div>
          )}

          <div className="space-y-5 text-base leading-relaxed text-[#202B25]">
            {article.content.split("\n\n").map((para, i) => (
              <p key={i} className="whitespace-pre-line text-[#202B25]/90">
                {para}
              </p>
            ))}
          </div>

          <div className="mt-12 border border-[#DDE5DF] bg-[#F5F8F4] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <p className="font-heading text-base font-bold text-[#103D2B]">
                Need professional cleaning or waste management support?
              </p>
              <p className="text-xs text-[#68756D]">Request a site assessment from Ecogreen today.</p>
            </div>
            <Link
              href="/quote"
              className="bg-[#176B3A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#103D2B]"
            >
              Request a Quote
            </Link>
          </div>
        </div>
      </article>
    </PublicShell>
  );
}
