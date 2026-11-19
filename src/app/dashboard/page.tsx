"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Building2,
  Calendar,
  CalendarCheck2,
  DollarSign,
  MessageSquare,
  PhoneMissed,
  Plus,
  Save,
  Send,
  Settings,
  Webhook,
  Zap,
} from "lucide-react";
import { CalendarSlotsPanel } from "@/components/CalendarSlotsPanel";
import { NICHE_PRESETS, type NicheKey } from "@/lib/niche-presets";

interface BusinessRecord {
  id: string;
  slug: string;
  name: string;
  niche: NicheKey;
  phone: string | null;
  ownerEmail: string;
  ownerPhone: string | null;
  avgJobValueUsd: number;
  businessHours: string;
  greetingText: string;
  calendarUrl: string | null;
  timezone: string;
  workDaysJson: string;
  openHour: number;
  closeHour: number;
  slotDurationMin: number;
  calendarProvider: "builtin" | "ics" | "calcom";
  icsFeedUrl: string | null;
  hasCalcomApiKey: boolean;
  calcomEventTypeId: number | null;
  stats: {
    missedCalls: number;
    totalLeads: number;
    bookedAppointments: number;
    recoveredRevenueUsd: number;
  };
}

interface LeadRecord {
  id: string;
  callerPhone: string;
  callerName: string | null;
  serviceNeeded: string | null;
  urgency: string;
  status: string;
  estimatedValue: number;
  updatedAt: string;
  messages: {
    id: string;
    direction: "outbound" | "inbound";
    body: string;
    channel: string;
    createdAt: string;
  }[];
  appointments: {
    id: string;
    customerName: string;
    service: string;
    scheduledSlot: string;
    status: string;
  }[];
}

export default function DashboardPage() {
  const [businesses, setBusinesses] = useState<BusinessRecord[]>([]);
  const [selectedBizId, setSelectedBizId] = useState<string>("");
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [selectedLeadId, setSelectedLeadId] = useState<string>("");
  const [tab, setTab] = useState<"inbox" | "calendar" | "settings">("inbox");
  const [manualReply, setManualReply] = useState("");
  const [simulating, setSimulating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusToast, setStatusToast] = useState<string | null>(null);

  // Add client modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [newBizName, setNewBizName] = useState("");
  const [newBizNiche, setNewBizNiche] = useState<NicheKey>("dental");
  const [newBizEmail, setNewBizEmail] = useState("");

  // Settings form state
  const [editGreeting, setEditGreeting] = useState("");
  const [editHours, setEditHours] = useState("");
  const [editAvgValue, setEditAvgValue] = useState(850);
  const [editPhone, setEditPhone] = useState("");
  const [editCalendarUrl, setEditCalendarUrl] = useState("");

  const showToast = (msg: string) => {
    setStatusToast(msg);
    setTimeout(() => setStatusToast(null), 3000);
  };

  const fetchBusinesses = useCallback(async () => {
    const res = await fetch("/api/businesses");
    const data = await res.json();
    const list: BusinessRecord[] = data.businesses ?? [];
    setBusinesses(list);
    if (list.length > 0 && !selectedBizId) {
      setSelectedBizId(list[0].id);
    }
    return list;
  }, [selectedBizId]);

  const fetchLeads = useCallback(async (bizId: string) => {
    if (!bizId) return;
    const res = await fetch(`/api/leads?businessId=${encodeURIComponent(bizId)}`);
    const data = await res.json();
    const list: LeadRecord[] = data.leads ?? [];
    setLeads(list);
    if (list.length > 0) {
      setSelectedLeadId((prev) => (list.some((l) => l.id === prev) ? prev : list[0].id));
    } else {
      setSelectedLeadId("");
    }
  }, []);

  useEffect(() => {
    fetchBusinesses();
  }, [fetchBusinesses]);

  const currentBiz = businesses.find((b) => b.id === selectedBizId) ?? businesses[0];
  const currentLead = leads.find((l) => l.id === selectedLeadId) ?? leads[0];

  useEffect(() => {
    if (currentBiz) {
      fetchLeads(currentBiz.id);
      setEditGreeting(currentBiz.greetingText);
      setEditHours(currentBiz.businessHours);
      setEditAvgValue(currentBiz.avgJobValueUsd);
      setEditPhone(currentBiz.phone ?? "");
      setEditCalendarUrl(currentBiz.calendarUrl ?? "");
    }
  }, [currentBiz, fetchLeads]);

  async function simulateLiveWebhook() {
    if (!currentBiz || simulating) return;
    setSimulating(true);
    try {
      const randomLast4 = String(Math.floor(1000 + Math.random() * 9000));
      const callerPhone = `+1512555${randomLast4}`;

      await fetch(`/api/webhooks/twilio/voice?business=${encodeURIComponent(currentBiz.slug)}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "x-callbackai-simulate": "true",
        },
        body: JSON.stringify({
          From: callerPhone,
          To: currentBiz.phone ?? "+15125550199",
          CallStatus: "no-answer",
        }),
      });

      const sampleInbound =
        NICHE_PRESETS[currentBiz.niche]?.sampleCustomerPrompts[0] ??
        "Hi, I missed you guys — do you have an opening tomorrow?";

      await fetch(`/api/webhooks/twilio/sms?business=${encodeURIComponent(currentBiz.slug)}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "x-callbackai-simulate": "true",
        },
        body: JSON.stringify({
          From: callerPhone,
          To: currentBiz.phone ?? "+15125550199",
          Body: sampleInbound,
        }),
      });

      await fetchBusinesses();
      await fetchLeads(currentBiz.id);
      showToast(`Simulated missed call + AI SMS recovery for ${callerPhone}`);
    } finally {
      setSimulating(false);
    }
  }

  async function sendManualReply(e: React.FormEvent) {
    e.preventDefault();
    if (!currentLead || !manualReply.trim()) return;
    const res = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ leadId: currentLead.id, body: manualReply.trim() }),
    });
    if (res.ok) {
      setManualReply("");
      if (currentBiz) await fetchLeads(currentBiz.id);
      showToast("Manual reply sent to caller");
    }
  }

  async function saveBusinessSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!currentBiz) return;
    setSaving(true);
    try {
      const res = await fetch("/api/businesses", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: currentBiz.id,
          greetingText: editGreeting,
          businessHours: editHours,
          avgJobValueUsd: Number(editAvgValue),
          phone: editPhone || null,
          calendarUrl: editCalendarUrl || null,
        }),
      });
      if (res.ok) {
        await fetchBusinesses();
        showToast("AI receptionist settings saved");
      }
    } finally {
      setSaving(false);
    }
  }

  async function createClientBusiness(e: React.FormEvent) {
    e.preventDefault();
    if (!newBizName.trim() || !newBizEmail.trim()) return;
    const res = await fetch("/api/businesses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newBizName.trim(),
        niche: newBizNiche,
        ownerEmail: newBizEmail.trim(),
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setShowAddModal(false);
      setNewBizName("");
      setNewBizEmail("");
      await fetchBusinesses();
      if (data.business?.id) setSelectedBizId(data.business.id);
      showToast(`Added US client: ${data.business.name}`);
    }
  }

  const origin = typeof window !== "undefined" ? window.location.origin : "https://your-app.vercel.app";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {statusToast && (
        <div className="fixed right-5 bottom-5 z-50 rounded-xl bg-slate-900 px-4 py-3 text-xs font-semibold text-white shadow-lg">
          {statusToast}
        </div>
      )}

      {/* Top Controls */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Client Recovery Dashboard
          </h1>
          <p className="text-sm text-slate-500">
            Multi-tenant workspace for managing your US paying clients, AI conversations, and webhooks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2">
            <Building2 className="h-4 w-4 text-indigo-600" />
            <select
              value={currentBiz?.id ?? ""}
              onChange={(e) => setSelectedBizId(e.target.value)}
              className="bg-transparent text-sm font-semibold text-slate-900 outline-none"
            >
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({NICHE_PRESETS[b.niche]?.label ?? b.niche})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={simulateLiveWebhook}
            disabled={simulating || !currentBiz}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
          >
            <Zap className="h-3.5 w-3.5" />
            {simulating ? "Simulating..." : "Simulate Missed-Call Webhook"}
          </button>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Client
          </button>
        </div>
      </div>

      {/* KPI Row */}
      {currentBiz && (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: "Missed Calls Captured",
              value: currentBiz.stats.missedCalls,
              icon: PhoneMissed,
              accent: "text-rose-600 bg-rose-50",
            },
            {
              label: "Active SMS Leads",
              value: currentBiz.stats.totalLeads,
              icon: MessageSquare,
              accent: "text-indigo-600 bg-indigo-50",
            },
            {
              label: "Booked Appointments",
              value: currentBiz.stats.bookedAppointments,
              icon: CalendarCheck2,
              accent: "text-emerald-600 bg-emerald-50",
            },
            {
              label: "Recovered Revenue (USD)",
              value: `$${currentBiz.stats.recoveredRevenueUsd.toLocaleString()}`,
              icon: DollarSign,
              accent: "text-emerald-700 bg-emerald-100",
            },
          ].map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.label}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">{kpi.label}</span>
                  <div className={`rounded-lg p-2 ${kpi.accent}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-2 text-2xl font-extrabold text-slate-900">{kpi.value}</div>
              </div>
            );
          })}
        </div>
      )}

      {/* Sub-tabs */}
      <div className="mb-5 flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setTab("inbox")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
            tab === "inbox" ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <MessageSquare className="h-4 w-4" />
          SMS Recovery Inbox ({leads.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("calendar")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
            tab === "calendar" ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Calendar className="h-4 w-4" />
          Calendar &amp; Free Slots
        </button>
        <button
          type="button"
          onClick={() => setTab("settings")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
            tab === "settings" ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Settings className="h-4 w-4" />
          AI Settings &amp; Twilio Webhooks
        </button>
      </div>

      {tab === "calendar" && currentBiz ? (
        <CalendarSlotsPanel
          business={currentBiz}
          onSaved={fetchBusinesses}
          onToast={showToast}
        />
      ) : tab === "inbox" ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Lead List */}
          <div className="space-y-2.5 lg:col-span-4">
            {leads.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                No missed-call leads yet. Click <strong>Simulate Missed-Call Webhook</strong> above to test!
              </div>
            ) : (
              leads.map((lead) => {
                const selected = lead.id === currentLead?.id;
                const badgeColor =
                  lead.status === "booked"
                    ? "bg-emerald-100 text-emerald-800"
                    : lead.urgency === "emergency"
                      ? "bg-rose-100 text-rose-800"
                      : "bg-amber-100 text-amber-800";
                return (
                  <button
                    key={lead.id}
                    type="button"
                    onClick={() => setSelectedLeadId(lead.id)}
                    className={`w-full rounded-2xl border p-4 text-left transition ${
                      selected
                        ? "border-indigo-500 bg-indigo-50/40 shadow-xs"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">
                        {lead.callerName || lead.callerPhone}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${badgeColor}`}>
                        {lead.status}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500">{lead.callerPhone}</div>
                    <div className="mt-2 truncate text-xs font-medium text-slate-700">
                      {lead.serviceNeeded || lead.messages[lead.messages.length - 1]?.body || "Auto text-back sent"}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Active Conversation */}
          <div className="lg:col-span-8">
            {currentLead ? (
              <div className="flex h-[520px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-4">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      {currentLead.callerName || "Unknown Caller"}{" "}
                      <span className="ml-1 text-xs font-normal text-slate-500">
                        {currentLead.callerPhone}
                      </span>
                    </h2>
                    <p className="text-xs text-slate-600">
                      Service: <strong>{currentLead.serviceNeeded || "Qualifying..."}</strong> • Est. Value:{" "}
                      <strong>${currentLead.estimatedValue}</strong>
                    </p>
                  </div>
                  {currentLead.appointments[0] && (
                    <div className="rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
                      Booked: {currentLead.appointments[0].scheduledSlot}
                    </div>
                  )}
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto p-5">
                  {currentLead.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`flex flex-col ${m.direction === "outbound" ? "items-end" : "items-start"}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                          m.direction === "outbound"
                            ? "rounded-br-sm bg-indigo-600 text-white"
                            : "rounded-bl-sm bg-slate-100 text-slate-900"
                        }`}
                      >
                        {m.body}
                      </div>
                      <span className="mt-1 text-[10px] text-slate-400">
                        {m.direction === "outbound" ? "AI / Business" : "Caller"} • {m.channel}
                      </span>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={sendManualReply}
                  className="flex gap-2 border-t border-slate-200 bg-slate-50 p-3.5"
                >
                  <input
                    type="text"
                    value={manualReply}
                    onChange={(e) => setManualReply(e.target.value)}
                    placeholder="Take over conversation manually (sends SMS via Twilio / simulator)..."
                    className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                  >
                    <Send className="h-4 w-4" />
                    Send
                  </button>
                </form>
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
                Select a conversation on the left to inspect AI recovery messages.
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Settings & Webhooks Tab */
        currentBiz && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={saveBusinessSettings}
              className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7"
            >
              <h2 className="text-lg font-bold text-slate-900">AI Receptionist Profile</h2>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Instant Missed-Call Text-Back Message (&lt; 5 seconds)
                </label>
                <textarea
                  rows={3}
                  value={editGreeting}
                  onChange={(e) => setEditGreeting(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-900 outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Business Hours</label>
                  <input
                    type="text"
                    value={editHours}
                    onChange={(e) => setEditHours(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Avg Job / Patient Value (USD)
                  </label>
                  <input
                    type="number"
                    value={editAvgValue}
                    onChange={(e) => setEditAvgValue(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Assigned Twilio US Number
                  </label>
                  <input
                    type="text"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    placeholder="+15125550199"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Cal.com / Calendly Link
                  </label>
                  <input
                    type="text"
                    value={editCalendarUrl}
                    onChange={(e) => setEditCalendarUrl(e.target.value)}
                    placeholder="https://cal.com/client/booking"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <Save className="h-4 w-4" />
                {saving ? "Saving..." : "Save Client Settings"}
              </button>
            </form>

            <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-900 p-6 text-white lg:col-span-5">
              <div className="flex items-center gap-2 text-indigo-300">
                <Webhook className="h-5 w-5" />
                <h3 className="text-base font-bold">Twilio Webhook URLs</h3>
              </div>
              <p className="text-xs leading-relaxed text-slate-300">
                Paste these URLs into the client&apos;s Twilio US Phone Number settings to go live in 2 minutes:
              </p>
              <div className="space-y-3 text-xs">
                <div>
                  <div className="mb-1 font-semibold text-slate-400">Voice Status Callback (POST)</div>
                  <code className="block break-all rounded-lg bg-slate-800 p-2.5 text-emerald-300">
                    {`${origin}/api/webhooks/twilio/voice?business=${currentBiz.slug}`}
                  </code>
                </div>
                <div>
                  <div className="mb-1 font-semibold text-slate-400">Messaging Incoming SMS (POST)</div>
                  <code className="block break-all rounded-lg bg-slate-800 p-2.5 text-emerald-300">
                    {`${origin}/api/webhooks/twilio/sms?business=${currentBiz.slug}`}
                  </code>
                </div>
              </div>
              <div className="rounded-xl bg-slate-800/80 p-3.5 text-xs text-slate-300">
                <strong>Tip:</strong> Have the client enable <em>Conditional Call Forwarding (No Answer / Busy)</em> on
                their existing office line to their $1.15/mo Twilio number — they keep their existing phone number!
              </div>
            </div>
          </div>
        )
      )}

      {/* Add Client Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={createClientBusiness}
            className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-2xl"
          >
            <h3 className="text-lg font-bold text-slate-900">Onboard New US Client</h3>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Business Name</label>
              <input
                type="text"
                required
                value={newBizName}
                onChange={(e) => setNewBizName(e.target.value)}
                placeholder="e.g., Dallas Premier Dental"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Industry Niche</label>
              <select
                value={newBizNiche}
                onChange={(e) => setNewBizNiche(e.target.value as NicheKey)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {(Object.keys(NICHE_PRESETS) as NicheKey[]).map((key) => (
                  <option key={key} value={key}>
                    {NICHE_PRESETS[key].label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Owner Email</label>
              <input
                type="email"
                required
                value={newBizEmail}
                onChange={(e) => setNewBizEmail(e.target.value)}
                placeholder="owner@dallasdental.com"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Create Client
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
