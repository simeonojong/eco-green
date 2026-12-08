import type { Metadata } from "next";
import "./globals.css";
import { getCompanySettings, getPublishedServices } from "@/lib/data";

export async function generateMetadata(): Promise<Metadata> {
  const settings = getCompanySettings();
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  return {
    metadataBase: new URL(baseUrl),
    icons: {
      icon: [{ url: "/images/ecogreen/logo-mark.png", type: "image/png" }],
      shortcut: ["/images/ecogreen/logo-mark.png"],
      apple: [{ url: "/images/ecogreen/logo-mark.png", type: "image/png" }],
    },
    title: {
      default: `${settings.company_name} | ${settings.slogan}`,
      template: `%s | ${settings.company_name} Liberia`,
    },
    description:
      "Ecogreen is a Liberian-owned professional cleaning, janitorial, facility maintenance, fumigation, environmental consultancy, and waste management company serving Monrovia and beyond.",
    keywords: [
      "Cleaning company in Liberia",
      "Cleaning services in Monrovia",
      "Janitorial services in Liberia",
      "Office cleaning in Monrovia",
      "Waste management company in Liberia",
      "Facility management services in Liberia",
      "Deep cleaning services in Monrovia",
      "Fumigation services in Liberia",
      "Environmental consultancy in Liberia",
      "Commercial cleaning services in Liberia",
    ],
    openGraph: {
      type: "website",
      locale: "en_LR",
      siteName: settings.legal_name,
      title: `${settings.company_name} — ${settings.slogan}`,
      description:
        "Professional cleaning, facility maintenance, and sustainable waste management solutions for homes, businesses, and institutions across Liberia.",
      images: [{ url: "/images/ecogreen/ops-truck-medical-center.jpg", width: 1200, height: 630 }],
    },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = getCompanySettings();
  const services = getPublishedServices();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: settings.legal_name,
    alternateName: settings.company_name,
    description:
      "Liberian-owned professional cleaning, janitorial, facility maintenance, fumigation, environmental consultancy, and waste management company established in 2023.",
    foundingDate: String(settings.established_year),
    address: {
      "@type": "PostalAddress",
      streetAddress: "Crown Prince Plaza, Congo Town, Tubman Blvd",
      addressLocality: "Monrovia",
      addressCountry: "LR",
    },
    openingHours: "Mo-Fr 08:00-17:00",
    telephone: settings.phone_primary || undefined,
    email: settings.email_general || undefined,
    areaServed: "Monrovia and Liberia",
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Ecogreen Environmental & Facility Services",
      itemListElement: services.map((s) => ({
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: s.name, description: s.short_description },
      })),
    },
  };

  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/images/ecogreen/logo-mark.png" type="image/png" />
        <link rel="shortcut icon" href="/images/ecogreen/logo-mark.png" type="image/png" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/images/ecogreen/logo-mark.png" />
        <meta name="theme-color" content="#0D261C" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="ECOgreen" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-screen bg-white text-[#202B25] antialiased selection:bg-[#176B3A] selection:text-white">
        {children}
      </body>
    </html>
  );
}
