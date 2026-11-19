import { prisma } from "@/lib/prisma";
import { createCalcomBooking, fetchCalcomFreeSlots } from "@/lib/calendar/calcom";
import { fetchIcsBusyIntervals, type BusyInterval } from "@/lib/calendar/ics-parser";

export interface AvailableSlot {
  startIso: string;
  endIso: string;
  label: string;
  source: "builtin" | "ics" | "calcom";
}

export interface BusinessScheduleConfig {
  id: string;
  ownerEmail: string;
  timezone: string;
  workDaysJson: string;
  openHour: number;
  closeHour: number;
  slotDurationMin: number;
  calendarProvider: string;
  icsFeedUrl: string | null;
  calcomApiKey: string | null;
  calcomEventTypeId: number | null;
}

const US_TZ_OFFSETS_HOURS: Record<string, number> = {
  "America/New_York": -5,
  "America/Chicago": -6,
  "America/Denver": -7,
  "America/Phoenix": -7,
  "America/Los_Angeles": -8,
  UTC: 0,
};

function getApproxTzOffsetMinutes(date: Date, timeZone: string): number {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).formatToParts(date);

    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
    const hour = get("hour") === 24 ? 0 : get("hour");
    const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), hour, get("minute"), get("second"));
    return Math.round((asUtc - date.getTime()) / 60000);
  } catch {
    return (US_TZ_OFFSETS_HOURS[timeZone] ?? -6) * 60;
  }
}

export function formatSlotLabel(startDate: Date, timeZone: string): string {
  try {
    const datePart = new Intl.DateTimeFormat("en-US", {
      timeZone,
      weekday: "short",
      month: "short",
      day: "numeric",
    }).format(startDate);
    const timePart = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(startDate);
    return `${datePart} at ${timePart}`;
  } catch {
    return startDate.toUTCString();
  }
}

export function parseWorkDays(workDaysJson: string): number[] {
  try {
    const parsed = JSON.parse(workDaysJson);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map(Number).filter((d) => d >= 0 && d <= 6);
    }
  } catch {
    // fallback
  }
  return [1, 2, 3, 4, 5];
}

/**
 * Generates candidate future appointment slots respecting business timezone,
 * working days, open/close hours, and slot duration.
 */
export function generateCandidateSlots(params: {
  now?: Date;
  timezone: string;
  workDays: number[];
  openHour: number;
  closeHour: number;
  slotDurationMin: number;
  daysAhead?: number;
  source?: "builtin" | "ics";
}): AvailableSlot[] {
  const now = params.now ?? new Date();
  const minLeadTimeMs = 60 * 60 * 1000; // At least 1 hour from now
  const earliestAllowed = new Date(now.getTime() + minLeadTimeMs);
  const daysAhead = params.daysAhead ?? 5;
  const durationMin = Math.max(15, Math.min(240, params.slotDurationMin || 60));
  const durationMs = durationMin * 60 * 1000;
  const openH = Math.max(0, Math.min(22, params.openHour));
  const closeH = Math.max(openH + 1, Math.min(24, params.closeHour));

  const offsetMin = getApproxTzOffsetMinutes(now, params.timezone);
  const localNow = new Date(now.getTime() + offsetMin * 60000);
  const startYear = localNow.getUTCFullYear();
  const startMonth = localNow.getUTCMonth();
  const startDay = localNow.getUTCDate();

  const slots: AvailableSlot[] = [];

  for (let d = 0; d <= daysAhead + 2; d++) {
    const localDayMidnight = new Date(Date.UTC(startYear, startMonth, startDay + d, 0, 0, 0));
    const dayOfWeek = localDayMidnight.getUTCDay();
    if (!params.workDays.includes(dayOfWeek)) continue;

    for (let mins = openH * 60; mins + durationMin <= closeH * 60; mins += durationMin) {
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      // Convert local wall time back to UTC using exact offset at that date
      const approxUtc = new Date(Date.UTC(startYear, startMonth, startDay + d, h, m, 0) - offsetMin * 60000);
      const exactOffset = getApproxTzOffsetMinutes(approxUtc, params.timezone);
      const startUtc = new Date(Date.UTC(startYear, startMonth, startDay + d, h, m, 0) - exactOffset * 60000);
      const endUtc = new Date(startUtc.getTime() + durationMs);

      if (startUtc < earliestAllowed) continue;

      slots.push({
        startIso: startUtc.toISOString(),
        endIso: endUtc.toISOString(),
        label: formatSlotLabel(startUtc, params.timezone),
        source: params.source ?? "builtin",
      });
    }
  }

  return slots;
}

export function intervalsOverlap(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean {
  return aStart < bEnd && bStart < aEnd;
}

/**
 * Pure filter: removes any candidate slot overlapping booked DB appointments
 * or external calendar busy intervals.
 */
export function filterFreeSlots(params: {
  candidates: AvailableSlot[];
  bookedStartIsos: Set<string>;
  bookedLabels?: Set<string>;
  busyIntervals: BusyInterval[];
}): AvailableSlot[] {
  return params.candidates.filter((slot) => {
    if (params.bookedStartIsos.has(slot.startIso)) return false;
    if (params.bookedLabels?.has(slot.label)) return false;
    const s = new Date(slot.startIso);
    const e = new Date(slot.endIso);
    for (const busy of params.busyIntervals) {
      if (intervalsOverlap(s, e, busy.start, busy.end)) {
        return false;
      }
    }
    return true;
  });
}

/**
 * Unified 3-layer free-slot resolver:
 * 1. Cal.com API v2 (if configured)
 * 2. Built-in DB Schedule minus confirmed/blocked Appointment rows
 * 3. External Google/Apple .ics busy feed subtraction (if configured)
 */
export async function getAvailableSlots(
  business: BusinessScheduleConfig,
  options?: { limit?: number; daysAhead?: number; now?: Date }
): Promise<AvailableSlot[]> {
  const now = options?.now ?? new Date();
  const daysAhead = options?.daysAhead ?? 5;
  const limit = options?.limit ?? 12;
  const durationMs = Math.max(15, business.slotDurationMin || 60) * 60 * 1000;

  // Fetch active confirmed/blocked appointments from DB
  const activeAppointments = await prisma.appointment.findMany({
    where: {
      businessId: business.id,
      status: { in: ["confirmed", "blocked"] },
    },
    select: {
      scheduledStartIso: true,
      scheduledSlot: true,
    },
  });

  const bookedStartIsos = new Set<string>();
  const bookedLabels = new Set<string>();
  for (const appt of activeAppointments) {
    if (appt.scheduledStartIso) bookedStartIsos.add(appt.scheduledStartIso);
    bookedLabels.add(appt.scheduledSlot);
  }

  // Layer 3: Cal.com Free API v2 (highest fidelity, 2-way sync with Google/Outlook)
  if (
    business.calendarProvider === "calcom" &&
    business.calcomApiKey?.trim() &&
    business.calcomEventTypeId
  ) {
    const endWindow = new Date(now.getTime() + daysAhead * 24 * 60 * 60 * 1000);
    const calSlots = await fetchCalcomFreeSlots({
      apiKey: business.calcomApiKey.trim(),
      eventTypeId: business.calcomEventTypeId,
      startIso: now.toISOString(),
      endIso: endWindow.toISOString(),
      timeZone: business.timezone,
    });

    if (calSlots.length > 0) {
      const candidates: AvailableSlot[] = calSlots.map((s) => {
        const startDate = new Date(s.startIso);
        return {
          startIso: startDate.toISOString(),
          endIso: new Date(startDate.getTime() + durationMs).toISOString(),
          label: formatSlotLabel(startDate, business.timezone),
          source: "calcom",
        };
      });
      return filterFreeSlots({
        candidates,
        bookedStartIsos,
        bookedLabels,
        busyIntervals: [],
      }).slice(0, limit);
    }
  }

  // Layer 1 + Layer 2: Built-in business schedule + optional .ics busy subtraction
  const workDays = parseWorkDays(business.workDaysJson);
  let busyIntervals: BusyInterval[] = [];
  let source: "builtin" | "ics" = "builtin";

  if (business.icsFeedUrl?.trim() && (business.calendarProvider === "ics" || business.calendarProvider === "builtin")) {
    busyIntervals = await fetchIcsBusyIntervals(business.icsFeedUrl.trim());
    if (busyIntervals.length > 0 || business.calendarProvider === "ics") {
      source = "ics";
    }
  }

  const candidates = generateCandidateSlots({
    now,
    timezone: business.timezone,
    workDays,
    openHour: business.openHour,
    closeHour: business.closeHour,
    slotDurationMin: business.slotDurationMin,
    daysAhead,
    source,
  });

  return filterFreeSlots({
    candidates,
    bookedStartIsos,
    bookedLabels,
    busyIntervals,
  }).slice(0, limit);
}

/**
 * Atomically checks and reserves a slot inside a DB transaction so two concurrent
 * callers can NEVER double-book the exact same time slot.
 */
export async function reserveSlotAtomically(params: {
  business: BusinessScheduleConfig;
  leadId?: string | null;
  customerName: string;
  customerPhone?: string;
  service: string;
  slotLabel: string;
  startIso?: string | null;
  status?: "confirmed" | "blocked";
}): Promise<
  | { ok: true; appointment: { id: string; scheduledSlot: string; scheduledStartIso: string | null; externalBookingId: string | null } }
  | { ok: false; conflict: true; nextAvailableSlots: AvailableSlot[] }
> {
  const status = params.status ?? "confirmed";

  const txResult = await prisma.$transaction(async (tx) => {
    const existing = await tx.appointment.findFirst({
      where: {
        businessId: params.business.id,
        status: { in: ["confirmed", "blocked"] },
        ...(params.startIso
          ? { scheduledStartIso: params.startIso }
          : { scheduledSlot: params.slotLabel }),
      },
    });

    if (existing) {
      return { conflict: true as const };
    }

    const created = await tx.appointment.create({
      data: {
        businessId: params.business.id,
        leadId: params.leadId ?? null,
        customerName: params.customerName,
        service: params.service,
        scheduledSlot: params.slotLabel,
        scheduledStartIso: params.startIso ?? null,
        status,
      },
    });

    return { conflict: false as const, appointment: created };
  });

  if (txResult.conflict) {
    const nextAvailableSlots = await getAvailableSlots(params.business, { limit: 3 });
    return { ok: false, conflict: true, nextAvailableSlots };
  }

  let externalBookingId: string | null = null;
  if (
    status === "confirmed" &&
    params.startIso &&
    params.business.calendarProvider === "calcom" &&
    params.business.calcomApiKey?.trim() &&
    params.business.calcomEventTypeId
  ) {
    const remote = await createCalcomBooking({
      apiKey: params.business.calcomApiKey.trim(),
      eventTypeId: params.business.calcomEventTypeId,
      startIso: params.startIso,
      customerName: params.customerName,
      customerEmail: params.business.ownerEmail,
      customerPhone: params.customerPhone,
      timeZone: params.business.timezone,
      notes: `Booked via CallBackAI SMS: ${params.service}`,
    });
    if (remote.ok && remote.bookingUid) {
      externalBookingId = remote.bookingUid;
      await prisma.appointment.update({
        where: { id: txResult.appointment.id },
        data: { externalBookingId },
      });
    }
  }

  return {
    ok: true,
    appointment: {
      id: txResult.appointment.id,
      scheduledSlot: txResult.appointment.scheduledSlot,
      scheduledStartIso: txResult.appointment.scheduledStartIso,
      externalBookingId,
    },
  };
}
