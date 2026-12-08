"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Inbox,
  FileText,
  Calendar,
  Briefcase,
  FolderKanban,
  Newspaper,
  MessageSquare,
  Image as ImageIcon,
  Settings,
  Shield,
  Users,
  LogOut,
  Download,
  Plus,
  Search,
  CheckCircle2,
  ExternalLink,
  Bell,
  DollarSign,
  KeyRound,
  MessageCircle,
  Printer,
  Menu,
  X,
  ClipboardCheck,
} from "lucide-react";
import { EcogreenLogo } from "@/components/brand/EcogreenLogo";
import { FinanceAndAccountsPanel } from "@/components/admin/FinanceAndAccountsPanel";
import { UsersRolesPanel } from "@/components/admin/UsersRolesPanel";
import { AccountSecurityForm } from "@/components/account/AccountSecurityForm";
import { InstallAppButton } from "@/components/pwa/InstallAppButton";
import { ChatPanel } from "@/components/chat/ChatPanel";
import { WorkflowIntakePanel } from "@/components/admin/WorkflowIntakePanel";

const CRM_STATUSES = [
  "New Inquiry",
  "Contacted",
  "Assessment Scheduled",
  "Assessment Completed",
  "Quotation Prepared",
  "Quotation Sent",
  "Negotiation",
  "Accepted",
  "Rejected",
  "Service Scheduled",
  "Completed",
  "Cancelled",
];

type TabId =
  | "intake"
  | "overview"
  | "finance"
  | "chat"
  | "inquiries"
  | "quotations"
  | "appointments"
  | "services"
  | "projects"
  | "articles"
  | "careers"
  | "messages"
  | "media"
  | "users"
  | "settings"
  | "audit"
  | "account";

export default function AdminDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<{
    fullName: string;
    roleName: string;
    roleSlug: string;
    email: string;
    phone?: string;
    avatarUrl?: string;
    permissions?: string[];
  } | null>(null);
  const [tab, setTab] = useState<TabId>("intake");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");

  // Data states
  const [overview, setOverview] = useState<Record<string, unknown> | null>(null);
  const [inquiries, setInquiries] = useState<Record<string, unknown>[]>([]);
  const [statusFilter, setStatusFilter] = useState("All");
  const [searchQ, setSearchQ] = useState("");
  const [quotations, setQuotations] = useState<Record<string, unknown>[]>([]);
  const [appointments, setAppointments] = useState<Record<string, unknown>[]>([]);
  const [services, setServices] = useState<Record<string, unknown>[]>([]);
  const [projects, setProjects] = useState<Record<string, unknown>[]>([]);
  const [testimonials, setTestimonials] = useState<Record<string, unknown>[]>([]);
  const [articles, setArticles] = useState<Record<string, unknown>[]>([]);
  const [jobs, setJobs] = useState<Record<string, unknown>[]>([]);
  const [applications, setApplications] = useState<Record<string, unknown>[]>([]);
  const [messages, setMessages] = useState<Record<string, unknown>[]>([]);
  const [media, setMedia] = useState<Record<string, unknown>[]>([]);
  const [users, setUsers] = useState<Record<string, unknown>[]>([]);
  const [roles, setRoles] = useState<Record<string, unknown>[]>([]);
  const [auditLogs, setAuditLogs] = useState<Record<string, unknown>[]>([]);
  const [deliveryLogs, setDeliveryLogs] = useState<Record<string, unknown>[]>([]);
  const [settings, setSettings] = useState<Record<string, unknown> | null>(null);

  // Quotation Builder form
  const [quoteSubmitting, setQuoteSubmitting] = useState(false);
  const [quoteError, setQuoteError] = useState("");
  const [quoteReceipt, setQuoteReceipt] = useState<{
    quotationNumber: string;
    totalAmount: number;
    emailStatus: string;
    whatsappStatus?: string;
    whatsappDirectUrl?: string | null;
    whatsappMessage?: string;
    credentials?: { email: string; password: string | null; loginUrl: string } | null;
  } | null>(null);
  const [quoteForm, setQuoteForm] = useState({
    serviceRequestId: "",
    customerName: "",
    customerCompany: "",
    customerEmail: "",
    customerPhone: "",
    customerAddress: "",
    serviceDescription: "",
    currency: "USD",
    discountAmount: 0,
    taxRate: 0,
    paymentTerms: "Net 15 days upon invoice",
    serviceDuration: "Monthly / As agreed",
    validUntil: "",
    status: "Sent",
    items: [{ description: "Monthly Waste Collection / Cleaning Service", quantity: 1, unit: "Month", unitPrice: 0 }],
  });

  // Quick forms
  const [newJob, setNewJob] = useState({ title: "", department: "Operations", location: "Monrovia, Liberia", employment_type: "Full-time", summary: "", is_published: true });
  const [newArticle, setNewArticle] = useState({ title: "", excerpt: "", content: "", is_published: true });
  const [newTestimonial, setNewTestimonial] = useState({ customer_name: "", organization: "", position: "", feedback: "", is_published: true });
  const [newAppt, setNewAppt] = useState({ title: "", appointment_type: "Site Assessment", location: "", scheduled_date: "", scheduled_time: "10:00 AM", service_request_id: "" });

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const loadTabData = useCallback(async (activeTab: TabId) => {
    if (activeTab === "overview") {
      const r = await fetch("/api/admin/overview");
      if (r.ok) setOverview(await r.json());
    } else if (activeTab === "inquiries") {
      const params = new URLSearchParams();
      if (statusFilter !== "All") params.set("status", statusFilter);
      if (searchQ) params.set("q", searchQ);
      const r = await fetch(`/api/service-requests?${params.toString()}`);
      if (r.ok) setInquiries((await r.json()).requests || []);
    } else if (activeTab === "quotations") {
      const r = await fetch("/api/quotations");
      if (r.ok) setQuotations((await r.json()).quotations || []);
    } else if (activeTab === "appointments") {
      const r = await fetch("/api/admin/resources?resource=appointments");
      if (r.ok) setAppointments((await r.json()).items || []);
    } else if (activeTab === "services") {
      const r = await fetch("/api/admin/resources?resource=services");
      if (r.ok) setServices((await r.json()).items || []);
    } else if (activeTab === "projects") {
      const [pRes, tRes] = await Promise.all([
        fetch("/api/admin/resources?resource=projects"),
        fetch("/api/admin/resources?resource=testimonials"),
      ]);
      if (pRes.ok) setProjects((await pRes.json()).items || []);
      if (tRes.ok) setTestimonials((await tRes.json()).items || []);
    } else if (activeTab === "articles") {
      const r = await fetch("/api/admin/resources?resource=articles");
      if (r.ok) setArticles((await r.json()).items || []);
    } else if (activeTab === "careers") {
      const [jRes, aRes] = await Promise.all([
        fetch("/api/admin/resources?resource=jobs"),
        fetch("/api/careers/apply"),
      ]);
      if (jRes.ok) setJobs((await jRes.json()).items || []);
      if (aRes.ok) setApplications((await aRes.json()).applications || []);
    } else if (activeTab === "messages") {
      const r = await fetch("/api/contact");
      if (r.ok) setMessages((await r.json()).messages || []);
    } else if (activeTab === "media") {
      const r = await fetch("/api/admin/resources?resource=media");
      if (r.ok) setMedia((await r.json()).items || []);
    } else if (activeTab === "users") {
      const r = await fetch("/api/admin/resources?resource=users");
      if (r.ok) {
        const d = await r.json();
        setUsers(d.items || []);
        setRoles(d.roles || []);
      }
    } else if (activeTab === "settings") {
      const r = await fetch("/api/admin/settings");
      if (r.ok) setSettings((await r.json()).settings);
    } else if (activeTab === "audit") {
      const [aRes, dRes] = await Promise.all([
        fetch("/api/admin/resources?resource=audit_logs"),
        fetch("/api/admin/resources?resource=delivery_logs"),
      ]);
      if (aRes.ok) setAuditLogs((await aRes.json()).items || []);
      if (dRes.ok) setDeliveryLogs((await dRes.json()).items || []);
    }
  }, [statusFilter, searchQ]);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (!d.user || d.user.roleSlug === "customer") {
          router.push("/login");
          return;
        }
        setUser(d.user);
        setLoading(false);
        loadTabData("overview");
      });
  }, [router, loadTabData]);

  useEffect(() => {
    if (user) loadTabData(tab);
  }, [tab, user, loadTabData]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  async function updateInquiryStatus(id: number, status: string) {
    const r = await fetch(`/api/service-requests/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (r.ok) {
      showToast(`Inquiry updated to "${status}".`);
      loadTabData("inquiries");
    }
  }

  async function convertToCustomer(id: number) {
    const r = await fetch(`/api/service-requests/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ convertToCustomer: true }),
    });
    if (r.ok) {
      showToast("Inquiry converted into a registered customer record.");
      loadTabData("inquiries");
    }
  }

  function exportInquiriesCsv() {
    const headers = ["Reference", "Name", "Company", "Type", "Phone", "Email", "Service", "Location", "Frequency", "Status", "Created"];
    const rows = inquiries.map((r) =>
      [r.reference_number, r.full_name, r.company_name || "", r.customer_type, r.phone, r.email || "", r.service_name, r.property_location, r.service_frequency, r.status, r.created_at]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(",")
    );
    const blob = new Blob([[headers.join(","), ...rows].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ecogreen-inquiries-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  }

  async function handleCreateQuotation(e: React.FormEvent) {
    e.preventDefault();
    setQuoteError("");
    setQuoteSubmitting(true);
    try {
      const r = await fetch("/api/quotations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...quoteForm,
          serviceRequestId: quoteForm.serviceRequestId ? Number(quoteForm.serviceRequestId) : null,
        }),
      });
      const d = await r.json();
      if (r.ok) {
        setQuoteReceipt({
          quotationNumber: d.quotationNumber,
          totalAmount: d.totalAmount,
          emailStatus: d.emailStatus,
          whatsappStatus: d.whatsappStatus,
          whatsappDirectUrl: d.whatsappDirectUrl,
          whatsappMessage: d.whatsappMessage,
          credentials: d.credentials || null,
        });
        showToast(`Quotation ${d.quotationNumber} approved & issued!`);
        await loadTabData("quotations");
      } else {
        setQuoteError(d.error || "Could not create quotation.");
        showToast(d.error || "Could not create quotation.");
      }
    } catch {
      setQuoteError("Network error while generating quotation. Please try again.");
      showToast("Network error while generating quotation.");
    } finally {
      setQuoteSubmitting(false);
    }
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    const r = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    if (r.ok) {
      showToast("Company settings saved and applied live.");
    }
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-[#F5F8F4] text-sm text-[#68756D]">Loading Ecogreen Administration...</div>;
  }

  const can = (perm?: string) => {
    if (!perm || !user) return true;
    if (user.roleSlug === "super_admin") return true;
    return (user.permissions || []).includes(perm);
  };

  type NavSection = "operations" | "website" | "account";
  const allNavItems: {
    id: TabId;
    label: string;
    section: NavSection;
    icon: React.ComponentType<{ className?: string }>;
    perm?: string;
  }[] = [
    // 1. COMPANY MANAGEMENT & OPERATIONS (Direct company workflow & client management)
    { id: "intake", label: "Operations Pipeline", section: "operations", icon: ClipboardCheck, perm: "dashboard.view" },
    { id: "overview", label: "Overview & Reports", section: "operations", icon: LayoutDashboard, perm: "dashboard.view" },
    { id: "finance", label: "Finance & Client Accounts", section: "operations", icon: DollarSign, perm: "customers.manage" },
    { id: "quotations", label: "Quotations & PDF", section: "operations", icon: FileText, perm: "quotations.view" },
    { id: "appointments", label: "Appointments", section: "operations", icon: Calendar, perm: "appointments.manage" },
    { id: "chat", label: "Client Support Chat", section: "operations", icon: MessageCircle, perm: "dashboard.view" },
    { id: "messages", label: "Contact Messages", section: "operations", icon: MessageSquare, perm: "messages.manage" },
    { id: "users", label: "Users, Roles & Permissions", section: "operations", icon: Shield, perm: "users.manage" },
    { id: "audit", label: "Audit & Notifications", section: "operations", icon: Bell, perm: "audit.view" },

    // 2. WEBSITE CONTENT & STRUCTURE (Edits public website pages & settings)
    { id: "services", label: "Services Catalog", section: "website", icon: Briefcase, perm: "content.manage" },
    { id: "projects", label: "Projects & Testimonials", section: "website", icon: FolderKanban, perm: "content.manage" },
    { id: "articles", label: "News & Insights", section: "website", icon: Newspaper, perm: "articles.manage" },
    { id: "careers", label: "Careers & Job Listings", section: "website", icon: Users, perm: "careers.manage" },
    { id: "media", label: "Media Library", section: "website", icon: ImageIcon, perm: "content.manage" },
    { id: "settings", label: "Website & Company Settings", section: "website", icon: Settings, perm: "settings.manage" },

    // 3. PERSONAL ACCOUNT
    { id: "account", label: "My Profile & Security", section: "account", icon: KeyRound },
  ];

  const navItems = allNavItems.filter((item) => can(item.perm));
  const navGroups: { key: string; title: string; subtitle: string; items: typeof navItems }[] = [
    {
      key: "operations",
      title: "Company Management",
      subtitle: "Clients, Quotes, Payments & Field Work",
      items: navItems.filter((i) => i.section === "operations"),
    },
    {
      key: "website",
      title: "Website Structure & CMS",
      subtitle: "Public Pages, Media & Site Settings",
      items: navItems.filter((i) => i.section === "website"),
    },
    {
      key: "account",
      title: "Account",
      subtitle: "",
      items: navItems.filter((i) => i.section === "account"),
    },
  ].filter((g) => g.items.length > 0);

  const metrics = (overview?.metrics || {}) as Record<string, number>;

  const activeNavLabel = navItems.find((n) => n.id === tab)?.label || "Administration";

  function selectTab(nextTab: TabId) {
    setTab(nextTab);
    setMobileNavOpen(false);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F8F4] flex flex-col lg:flex-row">
      {/* Mobile Sticky Top App Bar */}
      <div className="lg:hidden sticky top-0 z-40 bg-[#103D2B] text-white px-4 h-14 flex items-center justify-between border-b border-white/10 shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open navigation menu"
            className="h-9 w-9 rounded-lg bg-white/10 flex items-center justify-center text-white hover:bg-white/20 shrink-0"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#8FD16A] leading-none">
              ECOgreen Admin
            </p>
            <p className="text-sm font-bold text-white truncate mt-0.5">{activeNavLabel}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/"
            title="Public Website"
            className="h-9 w-9 rounded-lg bg-white/10 flex items-center justify-center text-white/85 hover:bg-white/20"
          >
            <ExternalLink className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => selectTab("account")}
            title="My Profile"
            className="h-9 w-9 rounded-full overflow-hidden border border-white/30 bg-[#176B3A] flex items-center justify-center text-xs font-bold text-white"
          >
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.fullName} className="h-full w-full object-cover" />
            ) : (
              (user?.fullName || "E").charAt(0).toUpperCase()
            )}
          </button>
        </div>
      </div>

      {/* Mobile Slide-Over Backdrop */}
      {mobileNavOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/55 backdrop-blur-xs"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar (Fixed Drawer on Mobile, Static Sidebar on Desktop) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[84vw] lg:static lg:w-64 bg-[#103D2B] text-white shrink-0 flex flex-col transform transition-transform duration-200 ease-out ${
          mobileNavOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="p-5 border-b border-white/10 flex items-center justify-between">
          <Link href="/" onClick={() => setMobileNavOpen(false)}>
            <EcogreenLogo variant="light" />
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/" title="View Public Site" className="hidden lg:inline text-white/60 hover:text-white">
              <ExternalLink className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close navigation menu"
              className="lg:hidden h-8 w-8 rounded-lg bg-white/10 flex items-center justify-center text-white hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-4 overflow-y-auto">
          {navGroups.map((group, gIdx) => (
            <div key={group.key} className={gIdx > 0 ? "pt-3 border-t border-white/15" : ""}>
              <div className="px-3 pb-1.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#8FD16A]">
                  {group.title}
                </p>
                {group.subtitle && (
                  <p className="text-[10px] text-white/45 leading-tight mt-0.5">{group.subtitle}</p>
                )}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => selectTab(item.id)}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-md text-xs font-medium text-left cursor-pointer active:scale-[0.98] transition-all ${
                        active ? "bg-[#176B3A] text-white shadow-xs" : "text-white/75 hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10 text-xs space-y-2.5">
          <div className="flex items-center gap-2.5">
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.fullName} className="h-9 w-9 rounded-full object-cover border border-white/30 shrink-0" />
            ) : (
              <span className="h-9 w-9 rounded-full bg-[#176B3A] flex items-center justify-center font-bold text-white shrink-0">
                {(user?.fullName || "E").charAt(0).toUpperCase()}
              </span>
            )}
            <div className="min-w-0">
              <p className="font-semibold text-white truncate">{user?.fullName}</p>
              <p className="text-white/60 truncate">{user?.roleName}</p>
            </div>
          </div>
          <InstallAppButton compact />
          <button
            onClick={handleLogout}
            className="w-full inline-flex items-center justify-center gap-2 border border-white/20 py-2 text-xs text-white/85 hover:bg-white/10"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="hidden lg:flex bg-white border-b border-[#DDE5DF] px-6 py-4 items-center justify-between">
          <h1 className="font-heading text-lg font-bold text-[#103D2B]">
            {activeNavLabel}
          </h1>
          {toast && (
            <span className="inline-flex items-center gap-1.5 bg-[#F5F8F4] border border-[#176B3A] px-3 py-1.5 text-xs font-semibold text-[#103D2B]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#176B3A]" />
              {toast}
            </span>
          )}
        </header>

        {toast && (
          <div className="lg:hidden mx-4 mt-3 flex items-center gap-1.5 bg-white border border-[#176B3A] px-3 py-2 text-xs font-semibold text-[#103D2B] shadow-xs">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#176B3A] shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        <main className="p-4 sm:p-6 pb-24 lg:pb-6 space-y-6 flex-1 min-w-0 overflow-x-hidden">
          {/* TAB 0: INTAKE & APPROVALS WORKFLOW */}
          {tab === "intake" && user && (
            <WorkflowIntakePanel
              roleSlug={user.roleSlug}
              permissions={user.permissions || []}
              onToast={showToast}
            />
          )}

          {/* TAB 1: OVERVIEW */}
          {tab === "overview" && (
            <div className="space-y-6">
              {/* Executive PDF Reports Bar */}
              <div className="border border-[#DCE3DE] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-heading text-xs font-bold uppercase tracking-wider text-[#0D261C]">
                    Executive PDF Reports &amp; Analysis
                  </p>
                  <p className="text-[11px] text-[#68756D]">
                    Role view: <strong>{user?.roleName}</strong> • Download branded PDF reports for management review
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {can("customers.manage") && (
                    <a
                      href="/api/reports/pdf?type=finance_summary"
                      className="inline-flex items-center gap-1.5 bg-[#0D261C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#176B3A]"
                    >
                      <Printer className="h-3.5 w-3.5" /> Financial PDF
                    </a>
                  )}
                  {can("inquiries.view") && (
                    <a
                      href="/api/reports/pdf?type=crm_report"
                      className="inline-flex items-center gap-1.5 border border-[#0D261C] px-3 py-1.5 text-xs font-semibold text-[#0D261C] hover:bg-[#F5F8F4]"
                    >
                      <Printer className="h-3.5 w-3.5" /> CRM Pipeline PDF
                    </a>
                  )}
                  <a
                    href="/api/reports/pdf?type=operations_report"
                    className="inline-flex items-center gap-1.5 border border-[#176B3A] px-3 py-1.5 text-xs font-semibold text-[#176B3A] hover:bg-[#F5F8F4]"
                  >
                    <Printer className="h-3.5 w-3.5" /> Operations &amp; Lifecycle PDF
                  </a>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: "Total Inquiries", val: metrics.totalInquiries ?? 0 },
                  { label: "New Inquiries", val: metrics.newInquiries ?? 0 },
                  { label: "Pending Quotations", val: metrics.pendingQuotations ?? 0 },
                  { label: "Accepted Quotations", val: metrics.acceptedQuotations ?? 0 },
                  { label: "Scheduled Services", val: metrics.scheduledServices ?? 0 },
                  { label: "Completed Services", val: metrics.completedServices ?? 0 },
                  { label: "Conversion Rate", val: `${metrics.conversionRate ?? 0}%` },
                  { label: "Unread Messages", val: metrics.unreadMessages ?? 0 },
                ].map((card) => (
                  <div key={card.label} className="border border-[#DDE5DF] bg-white p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#68756D]">{card.label}</p>
                    <p className="mt-2 font-heading text-3xl font-extrabold text-[#103D2B]">{card.val}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="border border-[#DDE5DF] bg-white p-6">
                  <h2 className="font-heading text-base font-bold text-[#202B25] mb-4">Most Requested Services (Live DB)</h2>
                  {((overview?.mostRequestedServices as { service_name: string; count: number }[]) || []).length === 0 ? (
                    <p className="text-xs text-[#68756D]">No inquiries logged yet. Live counts appear automatically as customers submit requests.</p>
                  ) : (
                    <div className="space-y-3">
                      {((overview?.mostRequestedServices as { service_name: string; count: number }[]) || []).map((s) => (
                        <div key={s.service_name} className="flex items-center justify-between text-sm">
                          <span className="text-[#202B25]">{s.service_name}</span>
                          <span className="font-bold text-[#176B3A]">{s.count}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="border border-[#DDE5DF] bg-white p-6">
                  <h2 className="font-heading text-base font-bold text-[#202B25] mb-4">Recent Inquiries</h2>
                  {((overview?.recentInquiries as Record<string, string>[]) || []).length === 0 ? (
                    <p className="text-xs text-[#68756D]">No inquiries yet. Submit one from /quote to see live CRM updates.</p>
                  ) : (
                    <div className="divide-y divide-[#EEF3EF]">
                      {((overview?.recentInquiries as Record<string, string>[]) || []).map((r) => (
                        <div key={r.id} className="py-2.5 flex items-center justify-between text-xs">
                          <div>
                            <span className="font-mono font-bold text-[#176B3A] mr-2">{r.reference_number}</span>
                            <span className="font-semibold text-[#202B25]">{r.full_name}</span>
                            <span className="text-[#68756D]"> — {r.service_name}</span>
                          </div>
                          <span className="bg-[#F5F8F4] border border-[#DDE5DF] px-2 py-0.5 font-semibold">{r.status}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 1B: FINANCE & CLIENT ACCOUNTS */}
          {tab === "finance" && <FinanceAndAccountsPanel onToast={showToast} />}

          {/* TAB 1C: CLIENT SUPPORT CHAT */}
          {tab === "chat" && <ChatPanel mode="staff" />}

          {/* TAB 2: CRM INQUIRIES */}
          {tab === "inquiries" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="h-4 w-4 text-[#68756D] absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Search ref, name, phone..."
                      value={searchQ}
                      onChange={(e) => setSearchQ(e.target.value)}
                      className="border border-[#CBD6CE] bg-white pl-9 pr-3 py-2 text-xs w-60"
                    />
                  </div>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="border border-[#CBD6CE] bg-white px-3 py-2 text-xs"
                  >
                    <option value="All">All Statuses</option>
                    {CRM_STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <button
                  onClick={exportInquiriesCsv}
                  className="inline-flex items-center gap-1.5 border border-[#176B3A] bg-white px-3.5 py-2 text-xs font-semibold text-[#176B3A] hover:bg-[#176B3A] hover:text-white"
                >
                  <Download className="h-3.5 w-3.5" /> Export CSV
                </button>
              </div>

              <div className="border border-[#DDE5DF] bg-white overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F5F8F4] border-b border-[#DDE5DF] uppercase text-[#68756D]">
                    <tr>
                      <th className="p-3">Reference</th>
                      <th className="p-3">Client</th>
                      <th className="p-3">Service &amp; Location</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF3EF]">
                    {inquiries.length === 0 ? (
                      <tr><td colSpan={5} className="p-8 text-center text-[#68756D]">No inquiries match your filter.</td></tr>
                    ) : (
                      inquiries.map((r) => (
                        <tr key={String(r.id)}>
                          <td className="p-3 font-mono font-bold text-[#176B3A]">{String(r.reference_number)}</td>
                          <td className="p-3">
                            <p className="font-semibold text-[#202B25]">{String(r.full_name)}</p>
                            <p className="text-[#68756D]">{String(r.company_name || r.customer_type)} • {String(r.phone)}</p>
                          </td>
                          <td className="p-3">
                            <p className="font-medium">{String(r.service_name)}</p>
                            <p className="text-[#68756D]">{String(r.property_location)} ({String(r.service_frequency)})</p>
                          </td>
                          <td className="p-3">
                            <select
                              value={String(r.status)}
                              onChange={(e) => updateInquiryStatus(Number(r.id), e.target.value)}
                              className="border border-[#CBD6CE] bg-[#F5F8F4] px-2 py-1 text-xs font-medium"
                            >
                              {CRM_STATUSES.map((s) => <option key={s}>{s}</option>)}
                            </select>
                          </td>
                          <td className="p-3 space-x-2 whitespace-nowrap">
                            <button
                              onClick={() => {
                                setQuoteForm((prev) => ({
                                  ...prev,
                                  serviceRequestId: String(r.id),
                                  customerName: String(r.full_name),
                                  customerCompany: String(r.company_name || ""),
                                  customerEmail: String(r.email || ""),
                                  customerPhone: String(r.phone || ""),
                                  customerAddress: String(r.property_location || ""),
                                  serviceDescription: `${r.service_name} — ${r.property_type} (${r.service_frequency})`,
                                }));
                                setTab("quotations");
                              }}
                              className="bg-[#176B3A] px-2.5 py-1 text-white font-semibold hover:bg-[#103D2B]"
                            >
                              Approve &amp; Quote
                            </button>
                            {!r.customer_id && (
                              <button
                                onClick={() => convertToCustomer(Number(r.id))}
                                className="border border-[#DDE5DF] px-2.5 py-1 text-[#202B25] hover:border-[#176B3A]"
                              >
                                Convert
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: QUOTATIONS & PDF GENERATOR */}
          {tab === "quotations" && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              <form onSubmit={handleCreateQuotation} className="xl:col-span-6 border border-[#DDE5DF] bg-white p-6 space-y-4">
                <h2 className="font-heading text-base font-bold text-[#103D2B]">Generate Branded Quotation</h2>
                {quoteError && (
                  <div className="border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                    {quoteError}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input required placeholder="Customer Name *" value={quoteForm.customerName} onChange={(e) => setQuoteForm({ ...quoteForm, customerName: e.target.value })} className="border border-[#CBD6CE] px-3 py-2 text-xs" />
                  <input placeholder="Company / Organization" value={quoteForm.customerCompany} onChange={(e) => setQuoteForm({ ...quoteForm, customerCompany: e.target.value })} className="border border-[#CBD6CE] px-3 py-2 text-xs" />
                  <input placeholder="Customer Phone" value={quoteForm.customerPhone} onChange={(e) => setQuoteForm({ ...quoteForm, customerPhone: e.target.value })} className="border border-[#CBD6CE] px-3 py-2 text-xs" />
                  <input type="email" placeholder="Customer Email" value={quoteForm.customerEmail} onChange={(e) => setQuoteForm({ ...quoteForm, customerEmail: e.target.value })} className="border border-[#CBD6CE] px-3 py-2 text-xs" />
                </div>
                <input required placeholder="Service Description *" value={quoteForm.serviceDescription} onChange={(e) => setQuoteForm({ ...quoteForm, serviceDescription: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-xs" />

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-[#68756D]">Line Items</span>
                    <button
                      type="button"
                      onClick={() => setQuoteForm({ ...quoteForm, items: [...quoteForm.items, { description: "", quantity: 1, unit: "Service", unitPrice: 0 }] })}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#176B3A]"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Item
                    </button>
                  </div>
                  {quoteForm.items.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2">
                      <input
                        required
                        placeholder="Item description"
                        value={item.description}
                        onChange={(e) => {
                          const items = [...quoteForm.items];
                          items[idx].description = e.target.value;
                          setQuoteForm({ ...quoteForm, items });
                        }}
                        className="col-span-6 border border-[#CBD6CE] px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="number"
                        min={1}
                        value={item.quantity}
                        onChange={(e) => {
                          const items = [...quoteForm.items];
                          items[idx].quantity = Number(e.target.value);
                          setQuoteForm({ ...quoteForm, items });
                        }}
                        className="col-span-2 border border-[#CBD6CE] px-2 py-1.5 text-xs"
                      />
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        placeholder="Unit Price"
                        value={item.unitPrice}
                        onChange={(e) => {
                          const items = [...quoteForm.items];
                          items[idx].unitPrice = Number(e.target.value);
                          setQuoteForm({ ...quoteForm, items });
                        }}
                        className="col-span-4 border border-[#CBD6CE] px-2 py-1.5 text-xs"
                      />
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <select value={quoteForm.currency} onChange={(e) => setQuoteForm({ ...quoteForm, currency: e.target.value })} className="border border-[#CBD6CE] px-2.5 py-2 text-xs">
                    <option value="USD">USD ($)</option>
                    <option value="LRD">LRD</option>
                  </select>
                  <input type="number" min={0} step="0.01" placeholder="Discount" value={quoteForm.discountAmount} onChange={(e) => setQuoteForm({ ...quoteForm, discountAmount: Number(e.target.value) })} className="border border-[#CBD6CE] px-2.5 py-2 text-xs" />
                  <input type="number" min={0} max={100} step="0.1" placeholder="Tax %" value={quoteForm.taxRate} onChange={(e) => setQuoteForm({ ...quoteForm, taxRate: Number(e.target.value) })} className="border border-[#CBD6CE] px-2.5 py-2 text-xs" />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <input placeholder="Payment Terms" value={quoteForm.paymentTerms} onChange={(e) => setQuoteForm({ ...quoteForm, paymentTerms: e.target.value })} className="border border-[#CBD6CE] px-2.5 py-2 text-xs" />
                  <input type="date" value={quoteForm.validUntil} onChange={(e) => setQuoteForm({ ...quoteForm, validUntil: e.target.value })} className="border border-[#CBD6CE] px-2.5 py-2 text-xs" />
                </div>

                <div className="bg-[#F5F8F4] border border-[#DDE5DF] px-3.5 py-2.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#526058]">Estimated Total:</span>
                  <span className="font-heading text-base font-extrabold text-[#176B3A]">
                    {quoteForm.currency}{" "}
                    {(() => {
                      const sub = quoteForm.items.reduce((s, i) => s + Number(i.quantity || 0) * Number(i.unitPrice || 0), 0);
                      const taxable = Math.max(0, sub - Number(quoteForm.discountAmount || 0));
                      const total = taxable + (taxable * Number(quoteForm.taxRate || 0)) / 100;
                      return total.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                    })()}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={quoteSubmitting}
                  className="w-full bg-[#176B3A] py-2.5 text-xs font-semibold text-white hover:bg-[#103D2B] disabled:opacity-60"
                >
                  {quoteSubmitting ? "Generating & Sending Quote..." : "Approve & Send Quote (Email + WhatsApp + Client Portal)"}
                </button>

                {quoteReceipt && (
                  <div className="border-2 border-[#176B3A] bg-[#F5F8F4] p-4 space-y-2.5 text-xs">
                    <p className="font-bold text-[#103D2B]">
                      Quotation {quoteReceipt.quotationNumber} Approved &amp; Issued!
                    </p>
                    <p className="text-[#526058]">Email Status: <strong>{quoteReceipt.emailStatus}</strong></p>
                    {quoteReceipt.credentials && (
                      <div className="bg-white border border-[#DDE5DF] p-3 space-y-1">
                        <p className="text-[10px] font-bold uppercase text-[#176B3A]">Auto-Generated Client Portal Login</p>
                        <p><strong>Portal URL:</strong> {quoteReceipt.credentials.loginUrl}</p>
                        <p><strong>Login Email:</strong> <span className="font-mono">{quoteReceipt.credentials.email}</span></p>
                        <p><strong>Password:</strong> <span className="font-mono font-bold text-[#176B3A]">{quoteReceipt.credentials.password || "(Existing password kept)"}</span></p>
                      </div>
                    )}
                    {quoteReceipt.whatsappDirectUrl && (
                      <a
                        href={quoteReceipt.whatsappDirectUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 bg-[#25D366] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#1da851]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Send Quote &amp; Login via WhatsApp Now
                      </a>
                    )}
                  </div>
                )}
              </form>

              <div className="xl:col-span-6 space-y-3">
                <h2 className="font-heading text-base font-bold text-[#202B25]">Issued Quotations ({quotations.length})</h2>
                {quotations.length === 0 ? (
                  <div className="border border-[#DDE5DF] bg-white p-8 text-xs text-[#68756D]">No quotations generated yet.</div>
                ) : (
                  quotations.map((q) => (
                    <div key={String(q.id)} className="border border-[#DDE5DF] bg-white p-4 flex items-center justify-between gap-3">
                      <div>
                        <p className="font-mono text-xs font-bold text-[#176B3A]">{String(q.quotation_number)} (Rev {String(q.revision_number)})</p>
                        <p className="text-sm font-bold text-[#202B25]">{String(q.customer_name)} {q.customer_company ? `— ${q.customer_company}` : ""}</p>
                        <p className="text-xs text-[#68756D]">
                          {String(q.currency)} {Number(q.total_amount).toLocaleString("en-US", { minimumFractionDigits: 2 })} • Status: <strong>{String(q.status)}</strong>
                        </p>
                      </div>
                      <a
                        href={`/api/quotations/${q.id}/pdf`}
                        className="inline-flex items-center gap-1.5 bg-[#103D2B] px-3 py-2 text-xs font-semibold text-white hover:bg-[#176B3A]"
                      >
                        <Download className="h-3.5 w-3.5" /> PDF
                      </a>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 4: APPOINTMENTS */}
          {tab === "appointments" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const r = await fetch("/api/admin/resources", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ resource: "appointments", data: newAppt }),
                  });
                  if (r.ok) {
                    showToast("Appointment scheduled.");
                    setNewAppt({ title: "", appointment_type: "Site Assessment", location: "", scheduled_date: "", scheduled_time: "10:00 AM", service_request_id: "" });
                    loadTabData("appointments");
                  }
                }}
                className="lg:col-span-5 border border-[#DDE5DF] bg-white p-6 space-y-3"
              >
                <h2 className="font-heading text-base font-bold text-[#103D2B]">Schedule Assessment / Service</h2>
                <input required placeholder="Appointment Title" value={newAppt.title} onChange={(e) => setNewAppt({ ...newAppt, title: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-xs" />
                <select value={newAppt.appointment_type} onChange={(e) => setNewAppt({ ...newAppt, appointment_type: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-xs">
                  <option>Site Assessment</option>
                  <option>Service Delivery</option>
                  <option>Quality Inspection</option>
                </select>
                <input required placeholder="Location" value={newAppt.location} onChange={(e) => setNewAppt({ ...newAppt, location: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-xs" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="date" required value={newAppt.scheduled_date} onChange={(e) => setNewAppt({ ...newAppt, scheduled_date: e.target.value })} className="border border-[#CBD6CE] px-3 py-2 text-xs" />
                  <input placeholder="Time" value={newAppt.scheduled_time} onChange={(e) => setNewAppt({ ...newAppt, scheduled_time: e.target.value })} className="border border-[#CBD6CE] px-3 py-2 text-xs" />
                </div>
                <button type="submit" className="w-full bg-[#176B3A] py-2.5 text-xs font-semibold text-white">Schedule</button>
              </form>

              <div className="lg:col-span-7 space-y-3">
                {appointments.length === 0 ? (
                  <div className="border border-[#DDE5DF] bg-white p-8 text-xs text-[#68756D]">No appointments scheduled yet.</div>
                ) : (
                  appointments.map((a) => (
                    <div key={String(a.id)} className="border border-[#DDE5DF] bg-white p-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-[#176B3A]">{String(a.appointment_type)} • {String(a.scheduled_date)} {String(a.scheduled_time || "")}</p>
                        <p className="text-sm font-bold text-[#202B25]">{String(a.title)}</p>
                        <p className="text-xs text-[#68756D]">{String(a.location)}</p>
                      </div>
                      <span className="bg-[#F5F8F4] border border-[#DDE5DF] px-2.5 py-1 text-xs font-semibold">{String(a.status)}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 5: SERVICES CMS */}
          {tab === "services" && (
            <div className="space-y-3">
              {services.map((s) => (
                <div key={String(s.id)} className="border border-[#DDE5DF] bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase text-[#65A844]">{String(s.pillar)}</p>
                    <h3 className="font-heading text-base font-bold text-[#202B25]">{String(s.name)}</h3>
                    <p className="text-xs text-[#68756D] mt-1 max-w-2xl">{String(s.short_description)}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Link href={`/services/${s.slug}`} target="_blank" className="border border-[#DDE5DF] px-3 py-1.5 text-xs font-semibold text-[#176B3A]">
                      View Page
                    </Link>
                    <button
                      onClick={async () => {
                        await fetch("/api/admin/resources", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ resource: "services", id: s.id, data: { is_published: !s.is_published } }),
                        });
                        showToast("Service visibility updated.");
                        loadTabData("services");
                      }}
                      className={`px-3 py-1.5 text-xs font-semibold text-white ${s.is_published ? "bg-[#176B3A]" : "bg-[#68756D]"}`}
                    >
                      {s.is_published ? "Published" : "Hidden"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 6: PROJECTS & TESTIMONIALS */}
          {tab === "projects" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h2 className="font-heading text-base font-bold text-[#202B25]">Verified Projects ({projects.length})</h2>
                {projects.map((p) => (
                  <div key={String(p.id)} className="border border-[#DDE5DF] bg-white p-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-[#202B25]">{String(p.title)}</p>
                      <p className="text-xs text-[#68756D]">{String(p.service_category)} • {String(p.location)}</p>
                    </div>
                    <button
                      onClick={async () => {
                        await fetch("/api/admin/resources", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ resource: "projects", id: p.id, data: { is_published: !p.is_published } }),
                        });
                        showToast("Project visibility updated.");
                        loadTabData("projects");
                      }}
                      className={`px-3 py-1 text-xs font-semibold text-white ${p.is_published ? "bg-[#176B3A]" : "bg-[#68756D]"}`}
                    >
                      {p.is_published ? "Published" : "Draft"}
                    </button>
                  </div>
                ))}
              </div>

              <div className="space-y-4">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const r = await fetch("/api/admin/resources", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ resource: "testimonials", data: newTestimonial }),
                    });
                    if (r.ok) {
                      showToast("Verified testimonial added (enable Show Testimonials in Settings to display publicly).");
                      setNewTestimonial({ customer_name: "", organization: "", position: "", feedback: "", is_published: true });
                      loadTabData("projects");
                    }
                  }}
                  className="border border-[#DDE5DF] bg-white p-5 space-y-3"
                >
                  <h2 className="font-heading text-base font-bold text-[#103D2B]">Add Genuine Client Testimonial</h2>
                  <input required placeholder="Client Full Name" value={newTestimonial.customer_name} onChange={(e) => setNewTestimonial({ ...newTestimonial, customer_name: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-xs" />
                  <div className="grid grid-cols-2 gap-2">
                    <input placeholder="Organization" value={newTestimonial.organization} onChange={(e) => setNewTestimonial({ ...newTestimonial, organization: e.target.value })} className="border border-[#CBD6CE] px-3 py-2 text-xs" />
                    <input placeholder="Position" value={newTestimonial.position} onChange={(e) => setNewTestimonial({ ...newTestimonial, position: e.target.value })} className="border border-[#CBD6CE] px-3 py-2 text-xs" />
                  </div>
                  <textarea required rows={3} placeholder="Verified client feedback..." value={newTestimonial.feedback} onChange={(e) => setNewTestimonial({ ...newTestimonial, feedback: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-xs" />
                  <button type="submit" className="bg-[#176B3A] px-4 py-2 text-xs font-semibold text-white">Save Testimonial</button>
                </form>
                <p className="text-xs text-[#68756D]">Stored testimonials: {testimonials.length}</p>
              </div>
            </div>
          )}

          {/* TAB 7: NEWS & ARTICLES */}
          {tab === "articles" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const r = await fetch("/api/admin/resources", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ resource: "articles", data: newArticle }),
                  });
                  if (r.ok) {
                    showToast("Article published to News & Insights.");
                    setNewArticle({ title: "", excerpt: "", content: "", is_published: true });
                    loadTabData("articles");
                  }
                }}
                className="lg:col-span-5 border border-[#DDE5DF] bg-white p-5 space-y-3"
              >
                <h2 className="font-heading text-base font-bold text-[#103D2B]">Publish News / Insight</h2>
                <input required placeholder="Article Title" value={newArticle.title} onChange={(e) => setNewArticle({ ...newArticle, title: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-xs" />
                <textarea required rows={2} placeholder="Short Excerpt / SEO Description" value={newArticle.excerpt} onChange={(e) => setNewArticle({ ...newArticle, excerpt: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-xs" />
                <textarea required rows={5} placeholder="Full Article Content" value={newArticle.content} onChange={(e) => setNewArticle({ ...newArticle, content: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-xs" />
                <button type="submit" className="w-full bg-[#176B3A] py-2.5 text-xs font-semibold text-white">Publish Article</button>
              </form>
              <div className="lg:col-span-7 space-y-3">
                {articles.map((a) => (
                  <div key={String(a.id)} className="border border-[#DDE5DF] bg-white p-4 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-[#202B25]">{String(a.title)}</p>
                      <p className="text-xs text-[#68756D]">{String(a.category_name || "General")} • {String(a.author_name)}</p>
                    </div>
                    <Link href={`/news/${a.slug}`} target="_blank" className="text-xs font-semibold text-[#176B3A]">View</Link>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 8: CAREERS */}
          {tab === "careers" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const r = await fetch("/api/admin/resources", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ resource: "jobs", data: newJob }),
                  });
                  if (r.ok) {
                    showToast("Job listing published on Careers page.");
                    setNewJob({ title: "", department: "Operations", location: "Monrovia, Liberia", employment_type: "Full-time", summary: "", is_published: true });
                    loadTabData("careers");
                  }
                }}
                className="lg:col-span-5 border border-[#DDE5DF] bg-white p-5 space-y-3"
              >
                <h2 className="font-heading text-base font-bold text-[#103D2B]">Publish Job Opening</h2>
                <input required placeholder="Job Title (e.g. Janitorial Supervisor)" value={newJob.title} onChange={(e) => setNewJob({ ...newJob, title: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-xs" />
                <div className="grid grid-cols-2 gap-2">
                  <input placeholder="Department" value={newJob.department} onChange={(e) => setNewJob({ ...newJob, department: e.target.value })} className="border border-[#CBD6CE] px-3 py-2 text-xs" />
                  <input placeholder="Location" value={newJob.location} onChange={(e) => setNewJob({ ...newJob, location: e.target.value })} className="border border-[#CBD6CE] px-3 py-2 text-xs" />
                </div>
                <textarea required rows={3} placeholder="Role summary & requirements" value={newJob.summary} onChange={(e) => setNewJob({ ...newJob, summary: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-xs" />
                <button type="submit" className="w-full bg-[#176B3A] py-2.5 text-xs font-semibold text-white">Publish Vacancy</button>
              </form>

              <div className="lg:col-span-7 space-y-4">
                <h3 className="font-heading text-sm font-bold text-[#202B25]">Job Listings ({jobs.length}) &amp; Applications ({applications.length})</h3>
                {applications.length === 0 ? (
                  <div className="border border-[#DDE5DF] bg-white p-6 text-xs text-[#68756D]">No employment applications submitted yet.</div>
                ) : (
                  applications.map((app) => (
                    <div key={String(app.id)} className="border border-[#DDE5DF] bg-white p-4 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-[#202B25]">{String(app.full_name)} — {String(app.position_title)}</p>
                        <p className="text-xs text-[#68756D]">{String(app.phone)} • {String(app.residential_location)} • {String(app.availability)}</p>
                      </div>
                      <select
                        value={String(app.status)}
                        onChange={async (e) => {
                          await fetch("/api/careers/apply", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ id: app.id, status: e.target.value }),
                          });
                          showToast("Application status updated.");
                          loadTabData("careers");
                        }}
                        className="border border-[#CBD6CE] px-2 py-1 text-xs"
                      >
                        <option>New</option>
                        <option>Shortlisted</option>
                        <option>Interviewed</option>
                        <option>Hired</option>
                        <option>Archived</option>
                      </select>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 9: CONTACT MESSAGES */}
          {tab === "messages" && (
            <div className="space-y-3">
              {messages.length === 0 ? (
                <div className="border border-[#DDE5DF] bg-white p-8 text-xs text-[#68756D]">No contact messages received yet.</div>
              ) : (
                messages.map((m) => (
                  <div key={String(m.id)} className="border border-[#DDE5DF] bg-white p-5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#176B3A]">{String(m.inquiry_type)} — {String(m.subject)}</span>
                      <span className="text-xs bg-[#F5F8F4] border border-[#DDE5DF] px-2 py-0.5">{String(m.status)}</span>
                    </div>
                    <p className="text-xs text-[#68756D]">{String(m.full_name)} ({String(m.phone)} {m.email ? `• ${m.email}` : ""})</p>
                    <p className="text-sm text-[#202B25]">{String(m.message)}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 10: MEDIA LIBRARY */}
          {tab === "media" && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {media.map((m) => (
                <div key={String(m.id)} className="border border-[#DDE5DF] bg-white overflow-hidden">
                  <img src={String(m.file_path)} alt={String(m.alt_text || m.title)} className="h-40 w-full object-cover" />
                  <div className="p-3">
                    <p className="text-xs font-bold text-[#202B25] truncate">{String(m.title)}</p>
                    <p className="text-[11px] text-[#68756D]">{String(m.category)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 11: USERS, ROLES & PERMISSIONS */}
          {tab === "users" && <UsersRolesPanel onToast={showToast} />}

          {/* TAB 14: MY ACCOUNT & LOGIN SECURITY */}
          {tab === "account" && user && (
            <AccountSecurityForm
              initialName={user.fullName}
              initialEmail={user.email}
              initialPhone={user.phone || ""}
              initialAvatar={user.avatarUrl || ""}
              onUpdated={(updated) => {
                setUser({
                  ...user,
                  fullName: updated.fullName,
                  email: updated.email,
                  avatarUrl: updated.avatarUrl ?? user.avatarUrl,
                });
                showToast("Your profile & login details have been updated.");
              }}
            />
          )}

          {/* TAB 12: COMPANY SETTINGS */}
          {tab === "settings" && settings && (
            <form onSubmit={saveSettings} className="max-w-3xl border border-[#DDE5DF] bg-white p-6 space-y-5">
              <h2 className="font-heading text-base font-bold text-[#103D2B]">
                Official Contact Details, Branding &amp; Feature Flags
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                {[
                  ["company_name", "Brand Name"],
                  ["legal_name", "Legal Company Name"],
                  ["phone_primary", "Primary Telephone"],
                  ["phone_secondary", "Secondary Telephone"],
                  ["whatsapp_number", "WhatsApp Business Number (digits, e.g. 231888603603)"],
                  ["email_general", "Official General Email"],
                  ["email_quotations", "Quotations Email"],
                  ["website_domain", "Website Domain (once configured)"],
                  ["operating_hours", "Operating Hours"],
                  ["google_maps_embed_url", "Google Maps Embed URL (optional)"],
                ].map(([key, label]) => (
                  <div key={key}>
                    <label className="block font-semibold uppercase tracking-wider text-[#68756D] mb-1">{label}</label>
                    <input
                      type="text"
                      value={String(settings[key] ?? "")}
                      onChange={(e) => setSettings({ ...settings, [key]: e.target.value })}
                      className="w-full border border-[#CBD6CE] px-3 py-2 text-xs text-[#202B25]"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#68756D] mb-1">Office Address</label>
                <input
                  type="text"
                  value={String(settings.address ?? "")}
                  onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                  className="w-full border border-[#CBD6CE] px-3 py-2 text-xs"
                />
              </div>

              <div className="border-t border-[#DDE5DF] pt-4 space-y-2.5 text-xs">
                <p className="font-bold uppercase tracking-wider text-[#103D2B]">Public Feature Flags</p>
                {[
                  ["customer_portal_enabled", "Enable Customer Portal (/portal)"],
                  ["show_projects", "Show Verified Projects Portfolio publicly"],
                  ["show_testimonials", "Show Client Testimonials publicly (only enable after adding genuine testimonials)"],
                ].map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(settings[key])}
                      onChange={(e) => setSettings({ ...settings, [key]: e.target.checked ? 1 : 0 })}
                      className="accent-[#176B3A]"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>

              <button type="submit" className="bg-[#176B3A] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#103D2B]">
                Save Company Settings
              </button>
            </form>
          )}

          {/* TAB 13: AUDIT & NOTIFICATION DELIVERY LOGS */}
          {tab === "audit" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="border border-[#DDE5DF] bg-white p-5">
                <h2 className="font-heading text-sm font-bold text-[#103D2B] mb-3">Audit Logs ({auditLogs.length})</h2>
                <div className="divide-y divide-[#EEF3EF] max-h-96 overflow-y-auto text-xs">
                  {auditLogs.map((l) => (
                    <div key={String(l.id)} className="py-2">
                      <span className="font-bold text-[#176B3A]">{String(l.action)}</span> on {String(l.entity_type)} #{String(l.entity_id || "-")}
                      <p className="text-[11px] text-[#68756D]">{String(l.user_email)} • {String(l.created_at)}</p>
                    </div>
                  ))}
                </div>
              </div>
              <div className="border border-[#DDE5DF] bg-white p-5">
                <h2 className="font-heading text-sm font-bold text-[#103D2B] mb-3">Notification Delivery Logs ({deliveryLogs.length})</h2>
                <div className="divide-y divide-[#EEF3EF] max-h-96 overflow-y-auto text-xs">
                  {deliveryLogs.length === 0 ? (
                    <p className="text-[#68756D]">No outbound notifications logged yet.</p>
                  ) : (
                    deliveryLogs.map((d) => (
                      <div key={String(d.id)} className="py-2">
                        <span className="font-semibold">{String(d.channel)}</span> &rarr; {String(d.recipient)} ({String(d.status)})
                        <p className="text-[11px] text-[#68756D]">{String(d.subject)} • {String(d.created_at)}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Mobile Bottom Quick-Navigation Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#DCE3DE] shadow-[0_-4px_16px_rgba(0,0,0,0.06)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 h-15">
          {[
            { id: "intake" as TabId, label: "Intake", icon: ClipboardCheck, perm: "dashboard.view" },
            { id: "overview" as TabId, label: "Overview", icon: LayoutDashboard, perm: "dashboard.view" },
            { id: "finance" as TabId, label: "Finance", icon: DollarSign, perm: "customers.manage" },
            { id: "chat" as TabId, label: "Chat", icon: MessageCircle, perm: "dashboard.view" },
          ]
            .filter((i) => can(i.perm))
            .map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTab(item.id)}
                  className={`flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition-colors ${
                    active ? "text-[#176B3A]" : "text-[#68756D]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="flex flex-col items-center justify-center gap-1 text-[10px] font-semibold text-[#68756D]"
          >
            <Menu className="h-4 w-4" />
            <span>Menu</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
