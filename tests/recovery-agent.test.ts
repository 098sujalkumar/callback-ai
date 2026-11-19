import { describe, expect, it } from "vitest";
import { runDeterministicRecoveryAgent } from "@/lib/ai/recovery-agent";
import { NICHE_PRESETS } from "@/lib/niche-presets";

const dentalBusiness = {
  name: "Austin Smile Dental",
  niche: "dental",
  businessHours: NICHE_PRESETS.dental.businessHours,
  avgJobValueUsd: 850,
  services: NICHE_PRESETS.dental.services,
  faqs: NICHE_PRESETS.dental.faqs,
  availableSlots: NICHE_PRESETS.dental.availableSlots,
};

describe("Deterministic AI Recovery Agent", () => {
  it("detects dental emergency urgency and offers available slots", () => {
    const decision = runDeterministicRecoveryAgent({
      business: dentalBusiness,
      history: [
        {
          direction: "outbound",
          body: NICHE_PRESETS.dental.greetingTemplate(dentalBusiness.name),
        },
      ],
      incomingMessage: "Hi, I have a painful cracked molar and need an emergency visit ASAP",
      currentLead: {},
    });

    expect(decision.urgency).toBe("emergency");
    expect(decision.extractedService).toBe("Emergency Toothache / Broken Tooth");
    expect(decision.nextStatus).toBe("qualifying");
    expect(decision.replyText).toContain(dentalBusiness.availableSlots[0]);
  });

  it("answers insurance FAQ while offering slots", () => {
    const decision = runDeterministicRecoveryAgent({
      business: dentalBusiness,
      history: [],
      incomingMessage: "Do you accept insurance for teeth whitening?",
      currentLead: {},
    });

    expect(decision.extractedService).toBe("Teeth Whitening");
    expect(decision.replyText.toLowerCase()).toContain("ppo");
    expect(decision.replyText).toContain(dentalBusiness.availableSlots[0]);
  });

  it("confirms appointment when slot and caller name are provided", () => {
    const slotOffer = `We can help! I have openings for: (1) ${dentalBusiness.availableSlots[0]} or (2) ${dentalBusiness.availableSlots[1]}. Which works better, and what's your name?`;
    const decision = runDeterministicRecoveryAgent({
      business: dentalBusiness,
      history: [{ direction: "outbound", body: slotOffer }],
      incomingMessage: "Option 1 works! My name is Alex Carter.",
      currentLead: {
        serviceNeeded: "Emergency Toothache / Broken Tooth",
        urgency: "emergency",
        status: "qualifying",
      },
    });

    expect(decision.nextStatus).toBe("booked");
    expect(decision.bookingConfirmed).toEqual({
      customerName: "Alex Carter",
      service: "Emergency Toothache / Broken Tooth",
      slot: dentalBusiness.availableSlots[0],
    });
    expect(decision.replyText).toContain("Alex Carter");
    expect(decision.replyText).toContain(dentalBusiness.availableSlots[0]);
  });

  it("holds slot and asks for name when slot is chosen without a name", () => {
    const slotOffer = `Openings: (1) ${dentalBusiness.availableSlots[0]} or (2) ${dentalBusiness.availableSlots[1]}.`;
    const step1 = runDeterministicRecoveryAgent({
      business: dentalBusiness,
      history: [{ direction: "outbound", body: slotOffer }],
      incomingMessage: "Option 2 please",
      currentLead: { serviceNeeded: "Teeth Whitening", status: "qualifying" },
    });

    expect(step1.nextStatus).toBe("qualifying");
    expect(step1.replyText).toContain(dentalBusiness.availableSlots[1]);
    expect(step1.replyText.toLowerCase()).toContain("name");

    const step2 = runDeterministicRecoveryAgent({
      business: dentalBusiness,
      history: [
        { direction: "outbound", body: slotOffer },
        { direction: "inbound", body: "Option 2 please" },
        { direction: "outbound", body: step1.replyText },
      ],
      incomingMessage: "Jordan Blake",
      currentLead: { serviceNeeded: "Teeth Whitening", status: "qualifying" },
    });

    expect(step2.nextStatus).toBe("booked");
    expect(step2.bookingConfirmed?.customerName).toBe("Jordan Blake");
    expect(step2.bookingConfirmed?.slot).toBe(dentalBusiness.availableSlots[1]);
  });
});
