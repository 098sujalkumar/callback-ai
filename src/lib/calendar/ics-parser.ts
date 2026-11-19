export interface BusyInterval {
  start: Date;
  end: Date;
  summary?: string;
}

function parseIcsDate(raw: string): Date | null {
  const value = raw.trim();
  // Format: YYYYMMDDTHHMMSSZ (UTC)
  const utcMatch = value.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/);
  if (utcMatch) {
    const [, y, m, d, hh, mm, ss] = utcMatch;
    return new Date(`${y}-${m}-${d}T${hh}:${mm}:${ss}.000Z`);
  }

  // Format: YYYYMMDDTHHMMSS (floating/local — treat as UTC baseline if no TZ offset given)
  const localMatch = value.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})$/);
  if (localMatch) {
    const [, y, m, d, hh, mm, ss] = localMatch;
    return new Date(`${y}-${m}-${d}T${hh}:${mm}:${ss}.000Z`);
  }

  // Format: YYYYMMDD (all-day event)
  const dateOnlyMatch = value.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (dateOnlyMatch) {
    const [, y, m, d] = dateOnlyMatch;
    return new Date(`${y}-${m}-${d}T00:00:00.000Z`);
  }

  const fallback = new Date(value);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

/**
 * Parses standard iCalendar (.ics) text from Google Calendar / Apple Calendar / Outlook
 * into busy intervals so CallBackAI never double-books over existing events.
 */
export function parseIcsBusyIntervals(icsText: string): BusyInterval[] {
  // Unfold RFC 5545 folded lines (CRLF + space/tab)
  const unfolded = icsText.replace(/\r\n[ \t]/g, "").replace(/\n[ \t]/g, "");
  const lines = unfolded.split(/\r?\n/);

  const intervals: BusyInterval[] = [];
  let inEvent = false;
  let start: Date | null = null;
  let end: Date | null = null;
  let summary: string | undefined;
  let isTransparent = false;
  let isCancelled = false;

  for (const line of lines) {
    if (line === "BEGIN:VEVENT") {
      inEvent = true;
      start = null;
      end = null;
      summary = undefined;
      isTransparent = false;
      isCancelled = false;
      continue;
    }

    if (line === "END:VEVENT") {
      if (inEvent && start && !isTransparent && !isCancelled) {
        const effectiveEnd = end && end > start ? end : new Date(start.getTime() + 60 * 60 * 1000);
        intervals.push({ start, end: effectiveEnd, summary });
      }
      inEvent = false;
      continue;
    }

    if (!inEvent) continue;

    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) continue;
    const keyPart = line.slice(0, colonIdx).toUpperCase();
    const valPart = line.slice(colonIdx + 1).trim();

    if (keyPart.startsWith("DTSTART")) {
      start = parseIcsDate(valPart);
    } else if (keyPart.startsWith("DTEND")) {
      end = parseIcsDate(valPart);
    } else if (keyPart === "SUMMARY") {
      summary = valPart;
    } else if (keyPart === "TRANSP" && valPart.toUpperCase() === "TRANSPARENT") {
      isTransparent = true;
    } else if (keyPart === "STATUS" && valPart.toUpperCase() === "CANCELLED") {
      isCancelled = true;
    }
  }

  return intervals;
}

export async function fetchIcsBusyIntervals(icsUrl: string): Promise<BusyInterval[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(icsUrl, {
      signal: controller.signal,
      headers: { Accept: "text/calendar, text/plain" },
      cache: "no-store",
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const text = await res.text();
    return parseIcsBusyIntervals(text);
  } catch (err) {
    console.warn("ICS feed fetch failed (falling back to DB availability):", err);
    return [];
  }
}
