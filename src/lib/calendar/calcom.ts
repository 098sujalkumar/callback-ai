export interface CalcomSlotResult {
  startIso: string;
}

/**
 * Fetches live free slots from Cal.com API v2 (100% free plan supports Google/Outlook/Apple sync).
 */
export async function fetchCalcomFreeSlots(params: {
  apiKey: string;
  eventTypeId: number;
  startIso: string;
  endIso: string;
  timeZone: string;
}): Promise<CalcomSlotResult[]> {
  try {
    const url = new URL("https://api.cal.com/v2/slots/available");
    url.searchParams.set("eventTypeId", String(params.eventTypeId));
    url.searchParams.set("startTime", params.startIso);
    url.searchParams.set("endTime", params.endIso);
    url.searchParams.set("timeZone", params.timeZone);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(url.toString(), {
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${params.apiKey}`,
        "cal-api-version": "2024-09-04",
      },
      cache: "no-store",
    });
    clearTimeout(timer);

    if (!res.ok) return [];
    const json = (await res.json()) as {
      data?: { slots?: Record<string, Array<{ time?: string; start?: string }>> };
    };

    const slotsByDay = json?.data?.slots ?? {};
    const out: CalcomSlotResult[] = [];
    for (const daySlots of Object.values(slotsByDay)) {
      for (const item of daySlots) {
        const startIso = item.start || item.time;
        if (startIso) out.push({ startIso });
      }
    }
    return out;
  } catch (err) {
    console.warn("Cal.com slots fetch failed (falling back to built-in schedule):", err);
    return [];
  }
}

/**
 * Books a confirmed appointment directly onto the client's Cal.com / Google / Outlook calendar.
 */
export async function createCalcomBooking(params: {
  apiKey: string;
  eventTypeId: number;
  startIso: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  timeZone: string;
  notes?: string;
}): Promise<{ ok: boolean; bookingUid?: string; error?: string }> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch("https://api.cal.com/v2/bookings", {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${params.apiKey}`,
        "Content-Type": "application/json",
        "cal-api-version": "2024-08-13",
      },
      body: JSON.stringify({
        eventTypeId: params.eventTypeId,
        start: params.startIso,
        attendee: {
          name: params.customerName,
          email: params.customerEmail,
          timeZone: params.timeZone,
          phoneNumber: params.customerPhone,
        },
        metadata: params.notes ? { notes: params.notes } : undefined,
      }),
    });
    clearTimeout(timer);

    const data = (await res.json()) as { data?: { uid?: string }; error?: { message?: string } };
    if (!res.ok) {
      return { ok: false, error: data?.error?.message ?? `Cal.com HTTP ${res.status}` };
    }
    return { ok: true, bookingUid: data?.data?.uid };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Cal.com booking error" };
  }
}
