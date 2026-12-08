"use client";

import React, { useEffect, useState, useCallback } from "react";
import { DollarSign, Briefcase, Users, AlertTriangle, Plus, Printer, Search, X } from "lucide-react";

interface FinanceData {
  summary: {
    totalBilledUsd: number;
    totalCollectedUsd: number;
    totalBalanceUsd: number;
    totalOverdueUsd: number;
    activeRetainers: number;
    workToBeDone: number;
    workDone: number;
  };
  customers: Record<string, string | number | null>[];
  jobs: Record<string, string | number | boolean | null>[];
  payments: Record<string, string | number | null>[];
}

const JOB_STATUSES = ["Work To Be Done", "In Progress", "Retainer Active", "Work Done", "Cancelled"];

export function FinanceAndAccountsPanel({ onToast }: { onToast: (msg: string) => void }) {
  const [data, setData] = useState<FinanceData | null>(null);
  const [subTab, setSubTab] = useState<"accounts" | "jobs" | "payments">("accounts");
  const [jobFilter, setJobFilter] = useState("All");
  const [financeSearch, setFinanceSearch] = useState("");

  const [custForm, setCustForm] = useState({
    fullName: "",
    companyName: "",
    customerType: "Corporate",
    email: "",
    phone: "",
    address: "",
    createPortalAccount: true,
    portalPassword: "",
  });

  const [jobForm, setJobForm] = useState({
    customerId: "",
    title: "",
    serviceType: "Integrated Waste Management & Disposal",
    jobCategory: "One-Time",
    status: "Work To Be Done",
    location: "Monrovia, Liberia",
    scheduledDate: "",
    retainerCycle: "",
    contractAmount: "",
    currency: "USD",
    dueDate: "",
    supervisorNotes: "",
  });

  const [payForm, setPayForm] = useState({
    customerId: "",
    jobId: "",
    amount: "",
    currency: "USD",
    paymentMethod: "Bank Transfer",
    paymentDate: new Date().toISOString().slice(0, 10),
    referenceCode: "",
    notes: "",
  });

  const loadFinance = useCallback(async () => {
    const res = await fetch("/api/admin/finance");
    if (res.ok) setData(await res.json());
  }, []);

  useEffect(() => {
    loadFinance();
  }, [loadFinance]);

  async function handleCreateCustomer(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/finance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create_customer", ...custForm }),
    });
    const d = await res.json();
    if (res.ok) {
      onToast("Client account created successfully.");
      setCustForm({
        fullName: "",
        companyName: "",
        customerType: "Corporate",
        email: "",
        phone: "",
        address: "",
        createPortalAccount: true,
        portalPassword: "",
      });
      loadFinance();
    } else {
      onToast(d.error || "Could not create client account.");
    }
  }

  async function handleCreateJob(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/finance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create_job", ...jobForm }),
    });
    const d = await res.json();
    if (res.ok) {
      onToast(`Job ${d.jobNumber} created and linked to client account.`);
      setJobForm({
        customerId: "",
        title: "",
        serviceType: "Integrated Waste Management & Disposal",
        jobCategory: "One-Time",
        status: "Work To Be Done",
        location: "Monrovia, Liberia",
        scheduledDate: "",
        retainerCycle: "",
        contractAmount: "",
        currency: "USD",
        dueDate: "",
        supervisorNotes: "",
      });
      loadFinance();
    } else {
      onToast(d.error || "Could not create job.");
    }
  }

  async function handleRecordPayment(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/finance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "record_payment", ...payForm }),
    });
    const d = await res.json();
    if (res.ok) {
      onToast(`Payment recorded — Receipt ${d.receiptNumber}.`);
      setPayForm({
        customerId: "",
        jobId: "",
        amount: "",
        currency: "USD",
        paymentMethod: "Bank Transfer",
        paymentDate: new Date().toISOString().slice(0, 10),
        referenceCode: "",
        notes: "",
      });
      loadFinance();
    } else {
      onToast(d.error || "Could not record payment.");
    }
  }

  async function updateJobStatus(jobId: number, status: string) {
    const res = await fetch("/api/admin/finance", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId, status }),
    });
    if (res.ok) {
      onToast(`Job updated to "${status}".`);
      loadFinance();
    }
  }

  if (!data) {
    return <div className="p-6 text-xs text-[#68756D]">Loading financial &amp; client account records...</div>;
  }

  const fmt = (n: number) => `$${Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}`;
  const filteredJobs =
    jobFilter === "All" ? data.jobs : data.jobs.filter((j) => String(j.status) === jobFilter);

  const selectedCustomerJobs = data.jobs.filter(
    (j) => String(j.customer_id) === String(payForm.customerId)
  );

  return (
    <div className="space-y-6">
      {/* Live Financial Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="border border-[#DCE3DE] bg-white p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#68756D]">Total Billed (USD)</p>
          <p className="mt-1.5 font-heading text-2xl font-extrabold text-[#0D261C]">{fmt(data.summary.totalBilledUsd)}</p>
          <p className="mt-1 text-[11px] text-[#68756D]">
            {data.summary.workToBeDone} To Do • {data.summary.activeRetainers} Retainers • {data.summary.workDone} Done
          </p>
        </div>
        <div className="border border-[#DCE3DE] bg-white p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#176B3A]">Total Collected</p>
          <p className="mt-1.5 font-heading text-2xl font-extrabold text-[#176B3A]">{fmt(data.summary.totalCollectedUsd)}</p>
          <p className="mt-1 text-[11px] text-[#68756D]">{data.payments.length} recorded payment(s)</p>
        </div>
        <div className="border border-[#DCE3DE] bg-white p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#68756D]">Balance Receivable</p>
          <p className="mt-1.5 font-heading text-2xl font-extrabold text-[#0D261C]">{fmt(data.summary.totalBalanceUsd)}</p>
          <p className="mt-1 text-[11px] text-[#68756D]">Across {data.customers.length} client account(s)</p>
        </div>
        <div className="border border-red-200 bg-red-50/60 p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-red-700 flex items-center gap-1">
            <AlertTriangle className="h-3.5 w-3.5" /> Due / Overdue
          </p>
          <p className="mt-1.5 font-heading text-2xl font-extrabold text-red-700">{fmt(data.summary.totalOverdueUsd)}</p>
          <p className="mt-1 text-[11px] text-red-700/80">Past job due date</p>
        </div>
      </div>

      {/* Sub-Tabs & Print Report Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE3DE] pb-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: "accounts", label: `Client Accounts (${data.customers.length})`, icon: Users },
            { id: "jobs", label: `Jobs & Retainers (${data.jobs.length})`, icon: Briefcase },
            { id: "payments", label: `Payments & Receipts (${data.payments.length})`, icon: DollarSign },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setSubTab(t.id as typeof subTab)}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold border ${
                  subTab === t.id
                    ? "bg-[#0D261C] text-white border-[#0D261C]"
                    : "bg-white text-[#25312B] border-[#DCE3DE] hover:border-[#176B3A]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
        <a
          href="/api/reports/pdf?type=finance_summary"
          className="inline-flex items-center gap-1.5 bg-[#176B3A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0D261C]"
        >
          <Printer className="h-3.5 w-3.5" />
          <span>Print Financial Report (PDF)</span>
        </a>
      </div>

      {/* Search Bar across Clients, Jobs & Payments */}
      <div className="bg-white border border-[#DCE3DE] p-3 flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-[#68756D] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={financeSearch}
            onChange={(e) => setFinanceSearch(e.target.value)}
            placeholder="Search client accounts, jobs, receipt #, phone, email, or payment method..."
            className="w-full border border-[#CBD6CE] bg-[#F7F9F7] focus:bg-white pl-9 pr-9 py-2 text-xs text-[#0D261C] focus:border-[#176B3A] focus:outline-none"
          />
          {financeSearch && (
            <button
              type="button"
              onClick={() => setFinanceSearch("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#68756D] hover:text-[#0D261C] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* SUBTAB 1: CLIENT ACCOUNTS */}
      {subTab === "accounts" && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <form onSubmit={handleCreateCustomer} className="xl:col-span-4 border border-[#DCE3DE] bg-white p-5 space-y-3">
            <h3 className="font-heading text-sm font-bold text-[#0D261C] flex items-center gap-1.5">
              <Plus className="h-4 w-4 text-[#176B3A]" /> Add Client Account
            </h3>
            <input required placeholder="Contact Full Name *" value={custForm.fullName} onChange={(e) => setCustForm({ ...custForm, fullName: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-xs" />
            <input placeholder="Company / Building Name" value={custForm.companyName} onChange={(e) => setCustForm({ ...custForm, companyName: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-xs" />
            <div className="grid grid-cols-2 gap-2">
              <select value={custForm.customerType} onChange={(e) => setCustForm({ ...custForm, customerType: e.target.value })} className="border border-[#CBD6CE] px-2.5 py-2 text-xs">
                <option>Corporate</option>
                <option>Commercial Building</option>
                <option>Government / NGO</option>
                <option>Healthcare</option>
                <option>Residential</option>
              </select>
              <input required placeholder="Phone *" value={custForm.phone} onChange={(e) => setCustForm({ ...custForm, phone: e.target.value })} className="border border-[#CBD6CE] px-2.5 py-2 text-xs" />
            </div>
            <input type="email" placeholder="Client Email" value={custForm.email} onChange={(e) => setCustForm({ ...custForm, email: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-xs" />
            <input placeholder="Address / Location" value={custForm.address} onChange={(e) => setCustForm({ ...custForm, address: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-xs" />
            <label className="flex items-center gap-2 text-xs pt-1">
              <input type="checkbox" checked={custForm.createPortalAccount} onChange={(e) => setCustForm({ ...custForm, createPortalAccount: e.target.checked })} className="accent-[#176B3A]" />
              <span>Also create Client Portal login</span>
            </label>
            {custForm.createPortalAccount && (
              <input
                type="password"
                minLength={8}
                required
                placeholder="Initial Portal Password (min 8 chars) *"
                value={custForm.portalPassword}
                onChange={(e) => setCustForm({ ...custForm, portalPassword: e.target.value })}
                className="w-full border border-[#CBD6CE] px-3 py-2 text-xs"
              />
            )}
            <button type="submit" className="w-full bg-[#176B3A] py-2.5 text-xs font-semibold text-white hover:bg-[#0D261C]">
              Save Client Account
            </button>
          </form>

          <div className="xl:col-span-8 border border-[#DCE3DE] bg-white overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F9F7] border-b border-[#DCE3DE] uppercase text-[#68756D]">
                <tr>
                  <th className="p-3">Client / Organization</th>
                  <th className="p-3">Jobs (To Do / Ret / Done)</th>
                  <th className="p-3 text-right">Billed</th>
                  <th className="p-3 text-right">Paid</th>
                  <th className="p-3 text-right">Balance</th>
                  <th className="p-3 text-right">Overdue</th>
                  <th className="p-3 text-right">Ledger</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3EF]">
                {data.customers.length === 0 ? (
                  <tr><td colSpan={7} className="p-8 text-center text-[#68756D]">No client accounts yet. Add your first client on the left.</td></tr>
                ) : (
                  data.customers
                    .filter((c) => {
                      const q = financeSearch.trim().toLowerCase();
                      if (!q) return true;
                      return `${c.full_name || ""} ${c.company_name || ""} ${c.email || ""} ${c.phone || ""} ${c.address || ""}`
                        .toLowerCase()
                        .includes(q);
                    })
                    .map((c) => (
                    <tr key={String(c.id)}>
                      <td className="p-3">
                        <p className="font-bold text-[#0D261C]">{String(c.company_name || c.full_name)}</p>
                        <p className="text-[#68756D]">{String(c.full_name)} • {String(c.phone)}</p>
                      </td>
                      <td className="p-3 font-mono text-[11px]">
                        {String(c.jobs_todo)} / {String(c.jobs_retainer)} / {String(c.jobs_done)}
                      </td>
                      <td className="p-3 text-right font-medium">{fmt(Number(c.total_billed))}</td>
                      <td className="p-3 text-right font-semibold text-[#176B3A]">{fmt(Number(c.total_paid))}</td>
                      <td className="p-3 text-right font-bold text-[#0D261C]">{fmt(Number(c.balance_due))}</td>
                      <td className={`p-3 text-right font-bold ${Number(c.overdue_amount) > 0 ? "text-red-600" : "text-[#68756D]"}`}>
                        {fmt(Number(c.overdue_amount))}
                      </td>
                      <td className="p-3 text-right">
                        <a
                          href={`/api/reports/pdf?type=customer_ledger&customerId=${c.id}`}
                          className="inline-flex items-center gap-1 border border-[#DCE3DE] px-2 py-1 text-[11px] font-semibold text-[#0D261C] hover:border-[#176B3A] hover:text-[#176B3A]"
                        >
                          <Printer className="h-3 w-3" /> PDF
                        </a>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBTAB 2: JOBS & RETAINERS */}
      {subTab === "jobs" && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <form onSubmit={handleCreateJob} className="xl:col-span-4 border border-[#DCE3DE] bg-white p-5 space-y-3">
            <h3 className="font-heading text-sm font-bold text-[#0D261C] flex items-center gap-1.5">
              <Plus className="h-4 w-4 text-[#176B3A]" /> Assign Job or Retainer
            </h3>
            <select required value={jobForm.customerId} onChange={(e) => setJobForm({ ...jobForm, customerId: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-xs">
              <option value="">Select Client Account *</option>
              {data.customers.map((c) => (
                <option key={String(c.id)} value={String(c.id)}>
                  {String(c.company_name || c.full_name)} ({String(c.phone)})
                </option>
              ))}
            </select>
            <input required placeholder="Job Title (e.g. Monthly Building Waste Collection) *" value={jobForm.title} onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-xs" />
            <div className="grid grid-cols-2 gap-2">
              <select value={jobForm.jobCategory} onChange={(e) => setJobForm({ ...jobForm, jobCategory: e.target.value, status: e.target.value === "Retainer" ? "Retainer Active" : "Work To Be Done" })} className="border border-[#CBD6CE] px-2.5 py-2 text-xs">
                <option>One-Time</option>
                <option>Retainer</option>
                <option>Building Contract</option>
                <option>Consultancy</option>
              </select>
              <select value={jobForm.status} onChange={(e) => setJobForm({ ...jobForm, status: e.target.value })} className="border border-[#CBD6CE] px-2.5 py-2 text-xs">
                {JOB_STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <input placeholder="Location" value={jobForm.location} onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-xs" />
            <div className="grid grid-cols-2 gap-2">
              <input type="number" step="0.01" min={0} required placeholder="Amount *" value={jobForm.contractAmount} onChange={(e) => setJobForm({ ...jobForm, contractAmount: e.target.value })} className="border border-[#CBD6CE] px-2.5 py-2 text-xs" />
              <select value={jobForm.currency} onChange={(e) => setJobForm({ ...jobForm, currency: e.target.value })} className="border border-[#CBD6CE] px-2.5 py-2 text-xs">
                <option value="USD">USD ($)</option>
                <option value="LRD">LRD</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] uppercase text-[#68756D]">Scheduled Date</label>
                <input type="date" value={jobForm.scheduledDate} onChange={(e) => setJobForm({ ...jobForm, scheduledDate: e.target.value })} className="w-full border border-[#CBD6CE] px-2 py-1.5 text-xs" />
              </div>
              <div>
                <label className="block text-[10px] uppercase text-[#68756D]">Payment Due Date</label>
                <input type="date" value={jobForm.dueDate} onChange={(e) => setJobForm({ ...jobForm, dueDate: e.target.value })} className="w-full border border-[#CBD6CE] px-2 py-1.5 text-xs" />
              </div>
            </div>
            <textarea rows={2} placeholder="Supervisor / Job Notes (visible to client)" value={jobForm.supervisorNotes} onChange={(e) => setJobForm({ ...jobForm, supervisorNotes: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-xs" />
            <button type="submit" className="w-full bg-[#176B3A] py-2.5 text-xs font-semibold text-white hover:bg-[#0D261C]">
              Create Job
            </button>
          </form>

          <div className="xl:col-span-8 space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {["All", ...JOB_STATUSES].map((st) => (
                <button
                  key={st}
                  onClick={() => setJobFilter(st)}
                  className={`px-3 py-1.5 text-xs font-semibold border ${
                    jobFilter === st ? "bg-[#176B3A] text-white border-[#176B3A]" : "bg-white border-[#DCE3DE] text-[#425048]"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <div className="border border-[#DCE3DE] bg-white overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F7F9F7] border-b border-[#DCE3DE] uppercase text-[#68756D]">
                  <tr>
                    <th className="p-3">Job # / Client</th>
                    <th className="p-3">Category &amp; Due</th>
                    <th className="p-3 text-right">Billed / Paid / Bal</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3EF]">
                  {filteredJobs.length === 0 ? (
                    <tr><td colSpan={4} className="p-8 text-center text-[#68756D]">No jobs match this filter.</td></tr>
                  ) : (
                    filteredJobs
                      .filter((j) => {
                        const q = financeSearch.trim().toLowerCase();
                        if (!q) return true;
                        return `${j.job_number || ""} ${j.title || ""} ${j.customer_name || ""} ${j.customer_company || ""} ${j.location || ""} ${j.status || ""}`
                          .toLowerCase()
                          .includes(q);
                      })
                      .map((j) => (
                      <tr key={String(j.id)}>
                        <td className="p-3">
                          <p className="font-mono font-bold text-[#176B3A]">{String(j.job_number)} — {String(j.title)}</p>
                          <p className="text-[#68756D]">{String(j.customer_company || j.customer_name)} • {String(j.location)}</p>
                        </td>
                        <td className="p-3">
                          <p className="font-medium">{String(j.job_category)}</p>
                          <p className={`text-[11px] ${j.is_overdue ? "text-red-600 font-bold" : "text-[#68756D]"}`}>
                            {j.due_date ? `Due: ${j.due_date}${j.is_overdue ? " (OVERDUE)" : ""}` : "No due date"}
                          </p>
                        </td>
                        <td className="p-3 text-right font-mono text-[11px]">
                          <p>{String(j.currency)} {Number(j.contract_amount).toFixed(2)}</p>
                          <p className="text-[#176B3A]">Paid: {Number(j.amount_paid).toFixed(2)}</p>
                          <p className="font-bold text-[#0D261C]">Bal: {Number(j.balance_due).toFixed(2)}</p>
                        </td>
                        <td className="p-3">
                          <select
                            value={String(j.status)}
                            onChange={(e) => updateJobStatus(Number(j.id), e.target.value)}
                            className="border border-[#CBD6CE] bg-[#F7F9F7] px-2 py-1 text-xs font-semibold"
                          >
                            {JOB_STATUSES.map((s) => <option key={s}>{s}</option>)}
                          </select>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 3: PAYMENTS & RECEIPTS */}
      {subTab === "payments" && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <form onSubmit={handleRecordPayment} className="xl:col-span-4 border border-[#DCE3DE] bg-white p-5 space-y-3">
            <h3 className="font-heading text-sm font-bold text-[#0D261C] flex items-center gap-1.5">
              <DollarSign className="h-4 w-4 text-[#176B3A]" /> Record Client Payment
            </h3>
            <select required value={payForm.customerId} onChange={(e) => setPayForm({ ...payForm, customerId: e.target.value, jobId: "" })} className="w-full border border-[#CBD6CE] px-3 py-2 text-xs">
              <option value="">Select Client *</option>
              {data.customers.map((c) => (
                <option key={String(c.id)} value={String(c.id)}>
                  {String(c.company_name || c.full_name)}
                </option>
              ))}
            </select>
            <select value={payForm.jobId} onChange={(e) => setPayForm({ ...payForm, jobId: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-xs">
              <option value="">Apply to Specific Job (Optional)</option>
              {selectedCustomerJobs.map((j) => (
                <option key={String(j.id)} value={String(j.id)}>
                  {String(j.job_number)} — {String(j.title)} (Bal: {Number(j.balance_due).toFixed(2)})
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" step="0.01" min={0.01} required placeholder="Amount Paid *" value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} className="border border-[#CBD6CE] px-2.5 py-2 text-xs" />
              <select value={payForm.currency} onChange={(e) => setPayForm({ ...payForm, currency: e.target.value })} className="border border-[#CBD6CE] px-2.5 py-2 text-xs">
                <option value="USD">USD ($)</option>
                <option value="LRD">LRD</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select value={payForm.paymentMethod} onChange={(e) => setPayForm({ ...payForm, paymentMethod: e.target.value })} className="border border-[#CBD6CE] px-2.5 py-2 text-xs">
                <option>Bank Transfer</option>
                <option>Cash</option>
                <option>Mobile Money (Lonestar/Orange)</option>
                <option>Cheque</option>
              </select>
              <input type="date" required value={payForm.paymentDate} onChange={(e) => setPayForm({ ...payForm, paymentDate: e.target.value })} className="border border-[#CBD6CE] px-2.5 py-2 text-xs" />
            </div>
            <input placeholder="Bank / MoMo Reference Code" value={payForm.referenceCode} onChange={(e) => setPayForm({ ...payForm, referenceCode: e.target.value })} className="w-full border border-[#CBD6CE] px-3 py-2 text-xs" />
            <button type="submit" className="w-full bg-[#176B3A] py-2.5 text-xs font-semibold text-white hover:bg-[#0D261C]">
              Record Payment &amp; Update Balance
            </button>
          </form>

          <div className="xl:col-span-8 border border-[#DCE3DE] bg-white overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F9F7] border-b border-[#DCE3DE] uppercase text-[#68756D]">
                <tr>
                  <th className="p-3">Receipt #</th>
                  <th className="p-3">Client &amp; Job</th>
                  <th className="p-3">Method &amp; Date</th>
                  <th className="p-3 text-right">Amount</th>
                  <th className="p-3 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3EF]">
                {data.payments.length === 0 ? (
                  <tr><td colSpan={5} className="p-8 text-center text-[#68756D]">No payments recorded yet.</td></tr>
                ) : (
                  data.payments
                    .filter((p) => {
                      const q = financeSearch.trim().toLowerCase();
                      if (!q) return true;
                      return `${p.receipt_number || ""} ${p.customer_name || ""} ${p.customer_company || ""} ${p.job_number || ""} ${p.job_title || ""} ${p.payment_method || ""} ${p.reference_code || ""}`
                        .toLowerCase()
                        .includes(q);
                    })
                    .map((p) => (
                    <tr key={String(p.id)}>
                      <td className="p-3 font-mono font-bold text-[#176B3A]">{String(p.receipt_number)}</td>
                      <td className="p-3">
                        <p className="font-bold text-[#0D261C]">{String(p.customer_company || p.customer_name)}</p>
                        <p className="text-[#68756D]">{p.job_number ? `${p.job_number} — ${p.job_title}` : "General Account Payment"}</p>
                      </td>
                      <td className="p-3 text-[#68756D]">
                        {String(p.payment_method)} • {String(p.payment_date)}
                        {p.reference_code ? ` (${p.reference_code})` : ""}
                      </td>
                      <td className="p-3 text-right font-bold text-[#176B3A]">
                        {String(p.currency)} {Number(p.amount).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="p-3 text-right">
                        <a
                          href={`/api/reports/pdf?type=receipt&paymentId=${p.id}`}
                          className="inline-flex items-center gap-1 border border-[#103D2B] px-2.5 py-1 text-[11px] font-semibold text-[#103D2B] hover:bg-[#103D2B] hover:text-white"
                        >
                          <Printer className="h-3 w-3" /> PDF
                        </a>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
