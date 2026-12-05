import type { MetadataRoute } from "next";
import { getPublishedServices, getPublishedArticles } from "@/lib/data";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const staticPages = [
    "",
    "/about",
    "/services",
    "/corporate",
    "/industries",
    "/sustainability",
    "/projects",
    "/careers",
    "/news",
    "/contact",
    "/quote",
    "/privacy",
    "/terms",
  ];

  const services = getPublishedServices().map((s) => ({
    url: `${base}/services/${s.slug}`,
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: 0.9,
  }));

  const articles = getPublishedArticles().map((a) => ({
    url: `${base}/news/${a.slug}`,
    lastModified: new Date(a.published_at || Date.now()),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  return [
    ...staticPages.map((p) => ({
      url: `${base}${p}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: p === "" ? 1.0 : 0.8,
    })),
    ...services,
    ...articles,
  ];
}
