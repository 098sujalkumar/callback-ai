import { describe, expect, it } from "vitest";
import { parseIcsBusyIntervals } from "@/lib/calendar/ics-parser";
import {
  filterFreeSlots,
  generateCandidateSlots,
} from "@/lib/calendar/availability";
import { runDeterministicRecoveryAgent } from "@/lib/ai/recovery-agent";
import { NICHE_PRESETS } from "@/lib/niche-presets";

describe("ICS Calendar Busy-Time Parser", () => {
  it("parses VEVENT busy windows and ignores transparent or cancelled events", () => {
    const sampleIcs = [
      "BEGIN:VCALENDAR",
      "BEGIN:VEVENT",
      "SUMMARY:Root Canal - Dr Patel",
      "DTSTART:20261123T160000Z",
      "DTEND:20261123T170000Z",
      "END:VEVENT",
      "BEGIN:VEVENT",
      "SUMMARY:Free Reminder",
      "TRANSP:TRANSPARENT",
      "DTSTART:20261123T180000Z",
      "DTEND:20261123T190000Z",
      "END:VEVENT",
      "BEGIN:VEVENT",
      "SUMMARY:Cancelled Cleaning",
      "STATUS:CANCELLED",
      "DTSTART:20261123T190000Z",
      "DTEND:20261123T200000Z",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const busy = parseIcsBusyIntervals(sampleIcs);
    expect(busy).toHaveLength(1);
    expect(busy[0].summary).toBe("Root Canal - Dr Patel");
    expect(busy[0].start.toISOString()).toBe("2026-11-23T16:00:00.000Z");
    expect(busy[0].end.toISOString()).toBe("2026-11-23T17:00:00.000Z");
  });
});

describe("Real-Time Slot Generation & Filtering", () => {
  it("generates slots only inside working days/hours and filters booked + busy times", () => {
    // Fixed Sunday afternoon UTC -> Monday Nov 23, 2026 is the next working day
    const fixedNow = new Date("2026-11-22T15:00:00.000Z");
    const candidates = generateCandidateSlots({
      now: fixedNow,
      timezone: "America/Chicago",
      workDays: [1, 2, 3, 4, 5], // Mon-Fri
      openHour: 9,
      closeHour: 12,
      slotDurationMin: 60,
      daysAhead: 2,
    });

    expect(candidates.length).toBeGreaterThanOrEqual(6);
    // First candidate should be Mon, Nov 23 at 9:00 AM CST (15:00Z)
    expect(candidates[0].label).toContain("Mon");
    expect(candidates[0].label).toContain("9:00 AM");

    // Suppose slot 0 is booked in DB and slot 1 overlaps an ICS calendar event
    const bookedStartIsos = new Set([candidates[0].startIso]);
    const busyIntervals = [
      {
        start: new Date(candidates[1].startIso),
        end: new Date(candidates[1].endIso),
      },
    ];

    const free = filterFreeSlots({
      candidates,
      bookedStartIsos,
      busyIntervals,
    });

    expect(free.some((s) => s.startIso === candidates[0].startIso)).toBe(false);
    expect(free.some((s) => s.startIso === candidates[1].startIso)).toBe(false);
    expect(free[0].startIso).toBe(candidates[2].startIso);
  });

  it("prevents double-booking in agent when previously offered slot was just taken", () => {
    const takenSlot = "Mon, Nov 23 at 9:00 AM";
    const freshSlots = ["Mon, Nov 23 at 10:00 AM", "Mon, Nov 23 at 11:00 AM"];

    const decision = runDeterministicRecoveryAgent({
      business: {
        name: "Austin Smile Dental",
        niche: "dental",
        businessHours: NICHE_PRESETS.dental.businessHours,
        avgJobValueUsd: 850,
        services: NICHE_PRESETS.dental.services,
        faqs: NICHE_PRESETS.dental.faqs,
        availableSlots: freshSlots,
      },
      history: [
        {
          direction: "outbound",
          body: `We can help! I have openings for: (1) ${takenSlot} or (2) ${freshSlots[0]}. Which works better for you, and what's your name?`,
        },
      ],
      incomingMessage: "Option 1 please! My name is Jordan Lee.",
      currentLead: { serviceNeeded: "Teeth Whitening", status: "qualifying" },
    });

    expect(decision.nextStatus).toBe("qualifying");
    expect(decision.bookingConfirmed).toBeUndefined();
    expect(decision.replyText).toContain("just booked");
    expect(decision.replyText).toContain(freshSlots[0]);
    expect(decision.replyText).toContain(freshSlots[1]);
  });
});
