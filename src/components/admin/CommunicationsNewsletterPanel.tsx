"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Mail,
  MessageSquare,
  MessageCircle,
  Newspaper,
  Send,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Trash2,
  Search,
  Users,
  Save,
} from "lucide-react";

interface CommsSettings {
  email_enabled: boolean;
  email_provider: string;
  resend_api_key: string;
  email_from: string;
  company_notification_email: string;
  sms_enabled: boolean;
  sms_provider: string;
  sms_account_sid: string;
  sms_auth_token: string;
  sms_from_number: string;
  sms_webhook_url: string;
  whatsapp_enabled: boolean;
  whatsapp_business_number: string;
  whatsapp_phone_number_id: string;
  whatsapp_api_token: string;
  whatsapp_auto_send: boolean;
  newsletter_auto_subscribe_clients: boolean;
  newsletter_auto_welcome_enabled: boolean;
  newsletter_welcome_subject: string;
  newsletter_welcome_body: string;
  newsletter_cadence: string;
}

interface Subscriber {
  id: number;
  email: string;
  full_name: string | null;
  source: string;
  is_subscribed: boolean;
  created_at: string;
}

interface Campaign {
  id: number;
  subject: string;
  body: string;
  recipients_count: number;
  sent_by: string;
  status: string;
  created_at: string;
}

export function CommunicationsNewsletterPanel({ onToast }: { onToast: (msg: string) => void }) {
  const [subTab, setSubTab] = useState<"email" | "sms" | "whatsapp" | "newsletter">("email");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState<string | null>(null);
  const [settings, setSettings] = useState<CommsSettings | null>(null);
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [testTarget, setTestTarget] = useState("");
  const [subSearch, setSubSearch] = useState("");
  const [newSub, setNewSub] = useState({ fullName: "", email: "" });
  const [broadcast, setBroadcast] = useState({ subject: "", body: "" });
  const [sendingBroadcast, setSendingBroadcast] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/admin/communications");
      if (r.ok) {
        const d = await r.json();
        setSettings(d.settings);
        setSubscribers(d.subscribers || []);
        setCampaigns(d.campaigns || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const r = await fetch("/api/admin/communications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (r.ok) {
        onToast("Email, SMS, WhatsApp & Newsletter settings saved live!");
        await loadData();
      } else {
        const d = await r.json();
        onToast(d.error || "Could not save settings.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function runTest(channel: "test_email" | "test_sms" | "test_whatsapp") {
    setTesting(channel);
    try {
      const r = await fetch("/api/admin/communications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: channel, to: testTarget }),
      });
      const d = await r.json();
      onToast(d.result?.status || (d.ok ? "Test sent!" : "Test logged — check API credentials."));
    } finally {
      setTesting(null);
    }
  }

  async function syncClients() {
    setTesting("sync");
    try {
      const r = await fetch("/api/admin/communications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sync_clients_to_newsletter" }),
      });
      const d = await r.json();
      if (r.ok) {
        onToast(`Synced existing clients! ${d.added} new subscriber(s) added.`);
        await loadData();
      }
    } finally {
      setTesting(null);
    }
  }

  async function addSubscriber(e: React.FormEvent) {
    e.preventDefault();
    const r = await fetch("/api/admin/communications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "add_subscriber", ...newSub }),
    });
    if (r.ok) {
      setNewSub({ fullName: "", email: "" });
      onToast("Subscriber added to newsletter.");
      await loadData();
    }
  }

  async function sendNewsletter(e: React.FormEvent) {
    e.preventDefault();
    setSendingBroadcast(true);
    try {
      const r = await fetch("/api/admin/communications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send_newsletter", ...broadcast }),
      });
      const d = await r.json();
      if (r.ok) {
        setBroadcast({ subject: "", body: "" });
        onToast(`Newsletter dispatched! Status: ${d.status}`);
        await loadData();
      } else {
        onToast(d.error || "Could not send newsletter.");
      }
    } finally {
      setSendingBroadcast(false);
    }
  }

  if (loading || !settings) {
    return <div className="bg-white border border-[#DDE5DF] p-8 text-xs text-[#68756D]">Loading Communications &amp; Newsletter Settings...</div>;
  }

  const inputClass = "w-full border border-[#CBD6CE] bg-white px-3 py-2 text-xs text-[#103D2B] focus:border-[#176B3A] focus:outline-none";
  const labelClass = "block text-[10px] font-bold uppercase tracking-wider text-[#68756D] mb-1";

  const filteredSubs = subscribers.filter((s) => {
    const q = subSearch.trim().toLowerCase();
    if (!q) return true;
    return `${s.email} ${s.full_name || ""} ${s.source}`.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#DDE5DF] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-base font-bold text-[#103D2B]">
            Email, SMS, WhatsApp &amp; Automatic Client Newsletter
          </h2>
          <p className="text-xs text-[#68756D] mt-0.5">
            Configure live delivery credentials for Email, SMS, and WhatsApp Business API, and manage automated newsletters for all EcoGreen clients.
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          className="inline-flex items-center gap-1.5 border border-[#176B3A] bg-[#F5F8F4] px-3 py-2 text-xs font-semibold text-[#103D2B] hover:bg-[#176B3A] hover:text-white cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "email", label: "Email Settings", icon: Mail },
          { id: "sms", label: "SMS Settings", icon: MessageSquare },
          { id: "whatsapp", label: "WhatsApp Settings", icon: MessageCircle },
          { id: "newsletter", label: `Client Newsletter (${subscribers.filter((s) => s.is_subscribed).length})`, icon: Newspaper },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as typeof subTab)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold border cursor-pointer transition-all ${
                subTab === t.id
                  ? "bg-[#103D2B] text-white border-[#103D2B]"
                  : "bg-white text-[#202B25] border-[#DDE5DF] hover:border-[#176B3A]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* EMAIL / SMS / WHATSAPP SETTINGS FORMS */}
      {subTab !== "newsletter" && (
        <form onSubmit={saveSettings} className="bg-white border border-[#DDE5DF] p-5 sm:p-6 space-y-5 max-w-3xl">
          {subTab === "email" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#EEF3EF] pb-3">
                <h3 className="font-heading text-sm font-bold text-[#103D2B]">Transactional Email Configuration (Resend)</h3>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#103D2B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.email_enabled}
                    onChange={(e) => setSettings({ ...settings, email_enabled: e.target.checked })}
                    className="accent-[#176B3A] h-4 w-4"
                  />
                  Email Enabled
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Resend API Key (re_...)</label>
                  <input
                    type="password"
                    value={settings.resend_api_key || ""}
                    onChange={(e) => setSettings({ ...settings, resend_api_key: e.target.value })}
                    placeholder="re_xxxxxxxxxxxxxxxxx"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>From Address</label>
                  <input
                    type="text"
                    value={settings.email_from || ""}
                    onChange={(e) => setSettings({ ...settings, email_from: e.target.value })}
                    placeholder="ECO-GREEN Liberia <notifications@ecogreenliberia.com>"
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className={labelClass}>Company Notification Inbox (Receives all website quotes, inquiries &amp; applications)</label>
                <input
                  type="email"
                  value={settings.company_notification_email || ""}
                  onChange={(e) => setSettings({ ...settings, company_notification_email: e.target.value })}
                  placeholder="ecogreenlr@gmail.com"
                  className={inputClass}
                />
              </div>
              <div className="border-t border-[#EEF3EF] pt-3 flex flex-wrap items-center gap-2">
                <input
                  type="email"
                  value={testTarget}
                  onChange={(e) => setTestTarget(e.target.value)}
                  placeholder="Test recipient email (e.g. ecogreenlr@gmail.com)"
                  className="flex-1 border border-[#CBD6CE] px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  disabled={testing === "test_email"}
                  onClick={() => runTest("test_email")}
                  className="inline-flex items-center gap-1.5 border border-[#103D2B] px-3.5 py-2 text-xs font-semibold text-[#103D2B] hover:bg-[#103D2B] hover:text-white cursor-pointer"
                >
                  {testing === "test_email" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                  Send Test Email
                </button>
              </div>
            </div>
          )}

          {subTab === "sms" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#EEF3EF] pb-3">
                <h3 className="font-heading text-sm font-bold text-[#103D2B]">SMS Gateway Configuration (Twilio / Custom Webhook)</h3>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#103D2B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.sms_enabled}
                    onChange={(e) => setSettings({ ...settings, sms_enabled: e.target.checked })}
                    className="accent-[#176B3A] h-4 w-4"
                  />
                  SMS Enabled
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>SMS Provider</label>
                  <select
                    value={settings.sms_provider || "twilio"}
                    onChange={(e) => setSettings({ ...settings, sms_provider: e.target.value })}
                    className={inputClass}
                  >
                    <option value="twilio">Twilio SMS</option>
                    <option value="webhook">Custom SMS Webhook / Local Gateway</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Sender ID / From Phone Number</label>
                  <input
                    type="text"
                    value={settings.sms_from_number || ""}
                    onChange={(e) => setSettings({ ...settings, sms_from_number: e.target.value })}
                    placeholder="+1... or ECOGREEN"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Account SID / API User</label>
                  <input
                    type="text"
                    value={settings.sms_account_sid || ""}
                    onChange={(e) => setSettings({ ...settings, sms_account_sid: e.target.value })}
                    placeholder="ACxxxxxxxxxxxxxxxx"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Auth Token / API Key</label>
                  <input
                    type="password"
                    value={settings.sms_auth_token || ""}
                    onChange={(e) => setSettings({ ...settings, sms_auth_token: e.target.value })}
                    placeholder="••••••••••••••••"
                    className={inputClass}
                  />
                </div>
              </div>
              {settings.sms_provider === "webhook" && (
                <div>
                  <label className={labelClass}>Custom SMS Webhook URL</label>
                  <input
                    type="url"
                    value={settings.sms_webhook_url || ""}
                    onChange={(e) => setSettings({ ...settings, sms_webhook_url: e.target.value })}
                    placeholder="https://sms-gateway.example.com/send"
                    className={inputClass}
                  />
                </div>
              )}
              <div className="border-t border-[#EEF3EF] pt-3 flex flex-wrap items-center gap-2">
                <input
                  type="tel"
                  value={testTarget}
                  onChange={(e) => setTestTarget(e.target.value)}
                  placeholder="Test phone number (e.g. +231 888 603603)"
                  className="flex-1 border border-[#CBD6CE] px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  disabled={testing === "test_sms"}
                  onClick={() => runTest("test_sms")}
                  className="inline-flex items-center gap-1.5 border border-[#103D2B] px-3.5 py-2 text-xs font-semibold text-[#103D2B] hover:bg-[#103D2B] hover:text-white cursor-pointer"
                >
                  {testing === "test_sms" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                  Send Test SMS
                </button>
              </div>
            </div>
          )}

          {subTab === "whatsapp" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#EEF3EF] pb-3">
                <h3 className="font-heading text-sm font-bold text-[#103D2B]">WhatsApp Business Cloud API Settings</h3>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#103D2B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.whatsapp_enabled}
                    onChange={(e) => setSettings({ ...settings, whatsapp_enabled: e.target.checked })}
                    className="accent-[#176B3A] h-4 w-4"
                  />
                  WhatsApp Enabled
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>WhatsApp Business Number</label>
                  <input
                    type="text"
                    value={settings.whatsapp_business_number || ""}
                    onChange={(e) => setSettings({ ...settings, whatsapp_business_number: e.target.value })}
                    placeholder="+231 888 603603"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Meta Phone Number ID</label>
                  <input
                    type="text"
                    value={settings.whatsapp_phone_number_id || ""}
                    onChange={(e) => setSettings({ ...settings, whatsapp_phone_number_id: e.target.value })}
                    placeholder="e.g. 109283746510293"
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className={labelClass}>WhatsApp Business Cloud API Permanent Access Token</label>
                <input
                  type="password"
                  value={settings.whatsapp_api_token || ""}
                  onChange={(e) => setSettings({ ...settings, whatsapp_api_token: e.target.value })}
                  placeholder="EAAG..."
                  className={inputClass}
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-[#202B25] cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.whatsapp_auto_send}
                  onChange={(e) => setSettings({ ...settings, whatsapp_auto_send: e.target.checked })}
                  className="accent-[#176B3A] h-4 w-4"
                />
                Automatically send quotes, logins &amp; payment receipts via WhatsApp Cloud API when token is configured
              </label>
              <div className="border-t border-[#EEF3EF] pt-3 flex flex-wrap items-center gap-2">
                <input
                  type="tel"
                  value={testTarget}
                  onChange={(e) => setTestTarget(e.target.value)}
                  placeholder="Test WhatsApp number (e.g. +231 888 603603)"
                  className="flex-1 border border-[#CBD6CE] px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  disabled={testing === "test_whatsapp"}
                  onClick={() => runTest("test_whatsapp")}
                  className="inline-flex items-center gap-1.5 border border-[#103D2B] px-3.5 py-2 text-xs font-semibold text-[#103D2B] hover:bg-[#103D2B] hover:text-white cursor-pointer"
                >
                  {testing === "test_whatsapp" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                  Test WhatsApp
                </button>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 bg-[#176B3A] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#103D2B] cursor-pointer disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            {saving ? "Saving Settings..." : "Save Configuration Live"}
          </button>
        </form>
      )}

      {/* AUTOMATIC CLIENT NEWSLETTER TAB */}
      {subTab === "newsletter" && (
        <div className="space-y-6">
          {/* Automation Rules */}
          <form onSubmit={saveSettings} className="bg-white border border-[#DDE5DF] p-5 space-y-4">
            <h3 className="font-heading text-sm font-bold text-[#103D2B]">
              Automatic Client Newsletter Settings
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <label className="flex items-start gap-2.5 border border-[#DDE5DF] bg-[#F7F9F7] p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.newsletter_auto_subscribe_clients}
                  onChange={(e) => setSettings({ ...settings, newsletter_auto_subscribe_clients: e.target.checked })}
                  className="accent-[#176B3A] h-4 w-4 mt-0.5"
                />
                <span>
                  <strong className="block text-[#103D2B]">Auto-Subscribe New Clients</strong>
                  Automatically enroll clients who request quotes or proposals.
                </span>
              </label>
              <label className="flex items-start gap-2.5 border border-[#DDE5DF] bg-[#F7F9F7] p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.newsletter_auto_welcome_enabled}
                  onChange={(e) => setSettings({ ...settings, newsletter_auto_welcome_enabled: e.target.checked })}
                  className="accent-[#176B3A] h-4 w-4 mt-0.5"
                />
                <span>
                  <strong className="block text-[#103D2B]">Auto-Send Welcome Issue</strong>
                  Instantly send a warm welcome newsletter when someone subscribes.
                </span>
              </label>
              <div className="border border-[#DDE5DF] bg-[#F7F9F7] p-3">
                <label className={labelClass}>Newsletter Cadence</label>
                <select
                  value={settings.newsletter_cadence || "Monthly"}
                  onChange={(e) => setSettings({ ...settings, newsletter_cadence: e.target.value })}
                  className={inputClass}
                >
                  <option value="Weekly">Weekly Digest</option>
                  <option value="Biweekly">Biweekly Digest</option>
                  <option value="Monthly">Monthly Sustainability Digest</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Welcome Newsletter Subject</label>
                <input
                  type="text"
                  value={settings.newsletter_welcome_subject || ""}
                  onChange={(e) => setSettings({ ...settings, newsletter_welcome_subject: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Welcome Newsletter Message</label>
                <input
                  type="text"
                  value={settings.newsletter_welcome_body || ""}
                  onChange={(e) => setSettings({ ...settings, newsletter_welcome_body: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 bg-[#103D2B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#176B3A] cursor-pointer"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
              Save Automation Rules
            </button>
          </form>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Compose & Send Broadcast */}
            <form onSubmit={sendNewsletter} className="lg:col-span-6 bg-white border border-[#DDE5DF] p-5 space-y-4">
              <h3 className="font-heading text-sm font-bold text-[#103D2B]">
                Send Newsletter Broadcast to All Active Clients
              </h3>
              <div>
                <label className={labelClass}>Newsletter Subject *</label>
                <input
                  required
                  value={broadcast.subject}
                  onChange={(e) => setBroadcast({ ...broadcast, subject: e.target.value })}
                  placeholder="e.g. EcoGreen Monrovia — Monthly Sustainability & Collection Update"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Newsletter Content *</label>
                <textarea
                  required
                  rows={6}
                  value={broadcast.body}
                  onChange={(e) => setBroadcast({ ...broadcast, body: e.target.value })}
                  placeholder="Write your update, sanitation tips, holiday pickup schedule, or new service announcement..."
                  className={inputClass}
                />
              </div>
              <button
                type="submit"
                disabled={sendingBroadcast}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#176B3A] py-2.5 text-xs font-semibold text-white hover:bg-[#103D2B] cursor-pointer disabled:opacity-60"
              >
                {sendingBroadcast ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                {sendingBroadcast
                  ? "Sending Newsletter..."
                  : `Send Newsletter to ${subscribers.filter((s) => s.is_subscribed).length} Subscriber(s)`}
              </button>

              {campaigns.length > 0 && (
                <div className="border-t border-[#EEF3EF] pt-3 space-y-2 text-xs">
                  <p className="text-[10px] font-bold uppercase text-[#68756D]">Sent Newsletter Campaigns ({campaigns.length})</p>
                  {campaigns.slice(0, 5).map((c) => (
                    <div key={c.id} className="flex items-center justify-between gap-2 bg-[#F7F9F7] px-3 py-2 border border-[#EEF3EF]">
                      <span className="font-semibold text-[#103D2B] truncate">{c.subject}</span>
                      <span className="text-[10px] font-bold text-[#176B3A] shrink-0">{c.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </form>

            {/* Subscribers Directory */}
            <div className="lg:col-span-6 bg-white border border-[#DDE5DF] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-heading text-sm font-bold text-[#103D2B] flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-[#176B3A]" />
                  Newsletter Subscribers ({subscribers.length})
                </h3>
                <button
                  type="button"
                  disabled={testing === "sync"}
                  onClick={syncClients}
                  className="inline-flex items-center gap-1.5 border border-[#176B3A] bg-[#F5F8F4] px-3 py-1.5 text-[11px] font-semibold text-[#103D2B] hover:bg-[#176B3A] hover:text-white cursor-pointer"
                >
                  {testing === "sync" ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
                  Sync All Existing Clients
                </button>
              </div>

              <form onSubmit={addSubscriber} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  placeholder="Client Name"
                  value={newSub.fullName}
                  onChange={(e) => setNewSub({ ...newSub, fullName: e.target.value })}
                  className="sm:col-span-4 border border-[#CBD6CE] px-2.5 py-1.5 text-xs"
                />
                <input
                  required
                  type="email"
                  placeholder="Email address *"
                  value={newSub.email}
                  onChange={(e) => setNewSub({ ...newSub, email: e.target.value })}
                  className="sm:col-span-5 border border-[#CBD6CE] px-2.5 py-1.5 text-xs"
                />
                <button type="submit" className="sm:col-span-3 bg-[#103D2B] text-white text-xs font-semibold py-1.5 hover:bg-[#176B3A] cursor-pointer">
                  + Add
                </button>
              </form>

              <div className="relative">
                <Search className="h-3.5 w-3.5 text-[#68756D] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={subSearch}
                  onChange={(e) => setSubSearch(e.target.value)}
                  placeholder="Search subscribers..."
                  className="w-full border border-[#CBD6CE] bg-[#F7F9F7] pl-8 pr-3 py-1.5 text-xs"
                />
              </div>

              <div className="divide-y divide-[#EEF3EF] max-h-72 overflow-y-auto text-xs">
                {filteredSubs.length === 0 ? (
                  <p className="py-6 text-center text-[#68756D]">No subscribers yet. Click &ldquo;Sync All Existing Clients&rdquo; above.</p>
                ) : (
                  filteredSubs.map((s) => (
                    <div key={s.id} className="py-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#103D2B] truncate">{s.full_name || s.email}</p>
                        <p className="text-[11px] text-[#68756D] truncate">
                          {s.email} &bull; {s.source} &bull; {s.is_subscribed ? "Active" : "Unsubscribed"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch("/api/admin/communications", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ action: "delete_subscriber", id: s.id }),
                          });
                          onToast("Subscriber removed.");
                          loadData();
                        }}
                        className="text-red-600 hover:text-red-800 p-1 cursor-pointer"
                        title="Remove subscriber"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
