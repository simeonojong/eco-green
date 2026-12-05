import React from "react";
import { getCompanySettings, getPublishedServices, buildWhatsAppLink } from "@/lib/data";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";

export function PublicShell({ children }: { children: React.ReactNode }) {
  const settings = getCompanySettings();
  const services = getPublishedServices();
  const whatsappUrl = buildWhatsAppLink(settings);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader settings={settings} services={services} whatsappUrl={whatsappUrl} />
      <main className="flex-1">{children}</main>
      <SiteFooter settings={settings} services={services} whatsappUrl={whatsappUrl} />
    </div>
  );
}
