"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Ban,
  Calendar,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  RefreshCw,
  Save,
  Trash2,
} from "lucide-react";

export interface CalendarBusinessConfig {
  id: string;
  name: string;
  timezone: string;
  workDaysJson: string;
  openHour: number;
  closeHour: number;
  slotDurationMin: number;
  calendarProvider: "builtin" | "ics" | "calcom";
  icsFeedUrl: string | null;
  hasCalcomApiKey: boolean;
  calcomEventTypeId: number | null;
}

interface FreeSlotItem {
  startIso: string;
  endIso: string;
  label: string;
  source: "builtin" | "ics" | "calcom";
}

interface ActiveAppointmentItem {
  id: string;
  customerName: string;
  service: string;
  scheduledSlot: string;
  scheduledStartIso: string | null;
  externalBookingId: string | null;
  status: string;
}

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const US_TIMEZONES = [
  { value: "America/New_York", label: "Eastern Time (New York / Miami)" },
  { value: "America/Chicago", label: "Central Time (Austin / Dallas / Chicago)" },
  { value: "America/Denver", label: "Mountain Time (Denver)" },
  { value: "America/Phoenix", label: "Arizona (Phoenix)" },
  { value: "America/Los_Angeles", label: "Pacific Time (LA / Seattle)" },
];

export function CalendarSlotsPanel({
  business,
  onSaved,
  onToast,
}: {
  business: CalendarBusinessConfig;
  onSaved: () => Promise<unknown>;
  onToast: (msg: string) => void;
}) {
  const [freeSlots, setFreeSlots] = useState<FreeSlotItem[]>([]);
  const [appointments, setAppointments] = useState<ActiveAppointmentItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Editable schedule state
  const [timezone, setTimezone] = useState(business.timezone || "America/Chicago");
  const [workDays, setWorkDays] = useState<number[]>(() => {
    try {
      return JSON.parse(business.workDaysJson) as number[];
    } catch {
      return [1, 2, 3, 4, 5];
    }
  });
  const [openHour, setOpenHour] = useState(business.openHour ?? 9);
  const [closeHour, setCloseHour] = useState(business.closeHour ?? 17);
  const [slotDurationMin, setSlotDurationMin] = useState(business.slotDurationMin ?? 60);
  const [provider, setProvider] = useState<"builtin" | "ics" | "calcom">(
    business.calendarProvider || "builtin"
  );
  const [icsFeedUrl, setIcsFeedUrl] = useState(business.icsFeedUrl ?? "");
  const [calcomApiKey, setCalcomApiKey] = useState("");
  const [calcomEventTypeId, setCalcomEventTypeId] = useState(
    business.calcomEventTypeId ? String(business.calcomEventTypeId) : ""
  );

  useEffect(() => {
    setTimezone(business.timezone || "America/Chicago");
    try {
      setWorkDays(JSON.parse(business.workDaysJson) as number[]);
    } catch {
      setWorkDays([1, 2, 3, 4, 5]);
    }
    setOpenHour(business.openHour ?? 9);
    setCloseHour(business.closeHour ?? 17);
    setSlotDurationMin(business.slotDurationMin ?? 60);
    setProvider(business.calendarProvider || "builtin");
    setIcsFeedUrl(business.icsFeedUrl ?? "");
    setCalcomApiKey("");
    setCalcomEventTypeId(business.calcomEventTypeId ? String(business.calcomEventTypeId) : "");
  }, [business]);

  const loadAvailability = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/availability?businessId=${encodeURIComponent(business.id)}`);
      const data = await res.json();
      if (data.ok) {
        setFreeSlots(data.freeSlots ?? []);
        setAppointments(data.appointments ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [business.id]);

  useEffect(() => {
    loadAvailability();
  }, [loadAvailability]);

  function toggleDay(dayIdx: number) {
    setWorkDays((prev) =>
      prev.includes(dayIdx)
        ? prev.length > 1
          ? prev.filter((d) => d !== dayIdx)
          : prev
        : [...prev, dayIdx].sort((a, b) => a - b)
    );
  }

  async function saveSchedule(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/businesses", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: business.id,
          timezone,
          workDaysJson: JSON.stringify(workDays),
          openHour: Number(openHour),
          closeHour: Number(closeHour),
          slotDurationMin: Number(slotDurationMin),
          calendarProvider: provider,
          icsFeedUrl: icsFeedUrl.trim() || null,
          calcomApiKey: calcomApiKey.trim(),
          calcomEventTypeId: calcomEventTypeId.trim() ? Number(calcomEventTypeId.trim()) : null,
        }),
      });
      if (res.ok) {
        await onSaved();
        await loadAvailability();
        onToast("Live slot schedule & calendar sync saved");
      }
    } finally {
      setSaving(false);
    }
  }

  async function blockSlot(slot: FreeSlotItem) {
    const res = await fetch("/api/availability", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "block",
        businessId: business.id,
        startIso: slot.startIso,
        label: slot.label,
        reason: "Owner Blocked",
      }),
    });
    if (res.ok) {
      await loadAvailability();
      onToast(`Blocked ${slot.label} — AI will no longer offer this slot`);
    }
  }

  async function freeUpAppointment(appointmentId: string, label: string) {
    const res = await fetch("/api/availability", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "cancel", appointmentId }),
    });
    if (res.ok) {
      await onSaved();
      await loadAvailability();
      onToast(`Freed up ${label} — AI can book this slot again`);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Live Free Slots + Booked/Blocked List */}
      <div className="space-y-6 lg:col-span-7">
        {/* Live Free Slots */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                <h2 className="text-base font-bold text-slate-900">
                  Live Free Slots (AI Offers These Next)
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Computed in real time for <strong>{business.name}</strong> ({timezone}) — booked & busy times are
                automatically excluded.
              </p>
            </div>
            <button
              type="button"
              onClick={loadAvailability}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>

          {freeSlots.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
              No free slots found in the next 5 days. Adjust working hours or free up blocked slots.
            </div>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {freeSlots.slice(0, 12).map((slot, idx) => (
                <div
                  key={slot.startIso}
                  className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/50 px-3.5 py-2.5"
                >
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-bold text-white">
                        {idx + 1}
                      </span>
                      {slot.label}
                    </div>
                    <div className="mt-0.5 text-[10px] font-medium uppercase tracking-wide text-emerald-700">
                      Free • Source: {slot.source}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => blockSlot(slot)}
                    title="Block this slot so AI won't offer it"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Ban className="h-3 w-3" />
                    Block
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Booked & Blocked Slots */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-4 flex items-center gap-2">
            <CalendarCheck2 className="h-5 w-5 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-900">
              Booked & Blocked Slots ({appointments.length})
            </h3>
          </div>
          {appointments.length === 0 ? (
            <p className="text-xs text-slate-500">No active bookings or blocked times yet.</p>
          ) : (
            <div className="space-y-2">
              {appointments.map((appt) => (
                <div
                  key={appt.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                      <span>{appt.scheduledSlot}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] uppercase ${
                          appt.status === "blocked"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-indigo-100 text-indigo-800"
                        }`}
                      >
                        {appt.status}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs text-slate-600">
                      {appt.customerName} — {appt.service}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => freeUpAppointment(appt.id, appt.scheduledSlot)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Free Up
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right: 3-Layer Free Calendar Sync Settings */}
      <form
        onSubmit={saveSchedule}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5"
      >
        <div className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-indigo-600" />
          <h2 className="text-base font-bold text-slate-900">
            Free Calendar & Slot Sync ($0/mo)
          </h2>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            Availability Source
          </label>
          <select
            value={provider}
            onChange={(e) => setProvider(e.target.value as "builtin" | "ics" | "calcom")}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900"
          >
            <option value="builtin">Built-in Free Schedule (Zero External Setup)</option>
            <option value="ics">Google / Apple Calendar .ics Busy Feed ($0)</option>
            <option value="calcom">Cal.com Free API v2 (2-Way Google/Outlook Sync)</option>
          </select>
        </div>

        {provider === "ics" && (
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-3.5">
            <label className="mb-1 block text-xs font-semibold text-indigo-900">
              Google / Apple Calendar Private .ics URL
            </label>
            <input
              type="url"
              value={icsFeedUrl}
              onChange={(e) => setIcsFeedUrl(e.target.value)}
              placeholder="https://calendar.google.com/calendar/ical/.../basic.ics"
              className="w-full rounded-lg border border-indigo-200 bg-white px-3 py-2 text-xs text-slate-900"
            />
            <p className="mt-1.5 text-[11px] leading-relaxed text-indigo-800">
              In Google Calendar → Settings → Secret address in iCal format. CallBackAI reads busy times automatically
              with $0 cost and zero OAuth setup.
            </p>
          </div>
        )}

        {provider === "calcom" && (
          <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-emerald-900">
                Cal.com API Key {business.hasCalcomApiKey && "(Saved — leave blank to keep)"}
              </label>
              <input
                type="password"
                value={calcomApiKey}
                onChange={(e) => setCalcomApiKey(e.target.value)}
                placeholder={business.hasCalcomApiKey ? "••••••••••••••••" : "cal_live_..."}
                className="w-full rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-emerald-900">
                Cal.com Event Type ID
              </label>
              <input
                type="number"
                value={calcomEventTypeId}
                onChange={(e) => setCalcomEventTypeId(e.target.value)}
                placeholder="e.g., 123456"
                className="w-full rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs text-slate-900"
              />
            </div>
            <p className="text-[11px] leading-relaxed text-emerald-800">
              Client connects Google/Outlook to a free Cal.com account → AI fetches live open slots AND books confirmed
              appointments straight onto their calendar.
            </p>
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">US Business Timezone</label>
          <select
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          >
            {US_TIMEZONES.map((tz) => (
              <option key={tz.value} value={tz.value}>
                {tz.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-600">Working Days</label>
          <div className="flex flex-wrap gap-1.5">
            {DAY_LABELS.map((label, idx) => {
              const active = workDays.includes(idx);
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => toggleDay(idx)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Open Hour</label>
            <input
              type="number"
              min={0}
              max={22}
              value={openHour}
              onChange={(e) => setOpenHour(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Close Hour</label>
            <input
              type="number"
              min={1}
              max={24}
              value={closeHour}
              onChange={(e) => setCloseHour(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-600">
              <Clock className="h-3 w-3" />
              Slot Min
            </label>
            <select
              value={slotDurationMin}
              onChange={(e) => setSlotDurationMin(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-sm"
            >
              <option value={30}>30m</option>
              <option value={45}>45m</option>
              <option value={60}>60m</option>
              <option value={90}>90m</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {saving ? "Saving Schedule..." : "Save Calendar & Refresh Free Slots"}
        </button>
      </form>
    </div>
  );
}
