export type NicheKey = "dental" | "hvac" | "plumbing" | "roofing" | "medspa";

export interface ServiceItem {
  name: string;
  priceRange: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface NichePreset {
  key: NicheKey;
  label: string;
  sampleBusinessName: string;
  avgJobValueUsd: number;
  businessHours: string;
  greetingTemplate: (bizName: string) => string;
  services: ServiceItem[];
  faqs: FaqItem[];
  availableSlots: string[];
  sampleCustomerPrompts: string[];
}

export const NICHE_PRESETS: Record<NicheKey, NichePreset> = {
  dental: {
    key: "dental",
    label: "Dental Clinic",
    sampleBusinessName: "Austin Smile Dental",
    avgJobValueUsd: 850,
    businessHours: "Mon-Fri 8:00 AM - 6:00 PM, Sat 9:00 AM - 2:00 PM",
    greetingTemplate: (biz) =>
      `Hi! Sorry we missed your call at ${biz}. Are you looking to book a dental visit, emergency toothache relief, or ask about insurance? Reply here and I can reserve a spot right away.`,
    services: [
      { name: "New Patient Exam & Cleaning", priceRange: "$129 - $199 (or $0 with PPO)" },
      { name: "Emergency Toothache / Broken Tooth", priceRange: "$99 exam + same-day treatment" },
      { name: "Teeth Whitening", priceRange: "$299 - $450" },
      { name: "Invisalign Consultation", priceRange: "Free consult ($3,500 - $5,500 plan)" },
      { name: "Dental Implants / Crowns", priceRange: "$1,200 - $3,800" },
    ],
    faqs: [
      { q: "Do you accept insurance?", a: "Yes, we accept most major PPO plans including Delta Dental, Cigna, MetLife, and Aetna, plus 0% financing." },
      { q: "Do you see emergencies same day?", a: "Yes, we hold daily slots for urgent tooth pain and broken teeth." },
    ],
    availableSlots: [
      "Tomorrow at 10:00 AM",
      "Tomorrow at 2:30 PM",
      "Thursday at 11:15 AM",
    ],
    sampleCustomerPrompts: [
      "Hi, I have a painful molar and need an emergency visit ASAP",
      "Do you accept Delta Dental for a cleaning & whitening?",
      "Looking to book a new patient checkup this week",
    ],
  },
  hvac: {
    key: "hvac",
    label: "HVAC & Cooling",
    sampleBusinessName: "LoneStar HVAC & Cooling",
    avgJobValueUsd: 1200,
    businessHours: "Mon-Sun 7:00 AM - 9:00 PM (24/7 Emergency Dispatch)",
    greetingTemplate: (biz) =>
      `Hi! Sorry we missed your call at ${biz} — our techs are on a job right now. Need AC/heating repair, a tune-up, or a system quote? Reply here and we'll get you on the schedule fast.`,
    services: [
      { name: "AC Not Cooling / Emergency Repair", priceRange: "$89 diagnostic (waived with repair)" },
      { name: "Furnace / Heating Repair", priceRange: "$89 diagnostic + parts" },
      { name: "Seasonal Tune-Up & Inspection", priceRange: "$79 flat" },
      { name: "New AC / Heat Pump Installation", priceRange: "$5,500 - $11,500 (free estimate)" },
    ],
    faqs: [
      { q: "How fast can a tech arrive?", a: "We offer same-day dispatch for no-cool/no-heat emergencies." },
      { q: "Is there a service call fee?", a: "$89 diagnostic fee, which is 100% waived if you move forward with the repair." },
    ],
    availableSlots: [
      "Today 4:00 PM - 6:00 PM",
      "Tomorrow 9:00 AM - 11:00 AM",
      "Tomorrow 1:00 PM - 3:00 PM",
    ],
    sampleCustomerPrompts: [
      "My AC is blowing warm air and it's 94 degrees inside!",
      "Need a free quote on replacing a 3-ton heat pump",
      "Want to schedule a seasonal AC tune-up",
    ],
  },
  plumbing: {
    key: "plumbing",
    label: "Plumbing Services",
    sampleBusinessName: "RapidFlow Plumbing Co.",
    avgJobValueUsd: 680,
    businessHours: "Mon-Sun 7:00 AM - 8:00 PM (24/7 Emergency)",
    greetingTemplate: (biz) =>
      `Hi! Sorry we missed your call at ${biz}. Dealing with a leak, clog, or water heater issue? Text us what's happening and we'll dispatch a licensed plumber ASAP.`,
    services: [
      { name: "Emergency Leak / Pipe Burst", priceRange: "$150 - $650" },
      { name: "Drain Cleaning / Hydro-Jetting", priceRange: "$129 - $350" },
      { name: "Water Heater Repair / Replacement", priceRange: "$450 - $2,400" },
    ],
    faqs: [
      { q: "Are you licensed and insured?", a: "Yes, fully licensed, bonded, and insured with upfront flat-rate pricing." },
    ],
    availableSlots: [
      "Today 3:00 PM - 5:00 PM",
      "Tomorrow 8:30 AM - 10:30 AM",
      "Tomorrow 1:30 PM - 3:30 PM",
    ],
    sampleCustomerPrompts: [
      "Our water heater is leaking on the garage floor!",
      "Kitchen sink is completely backed up",
    ],
  },
  roofing: {
    key: "roofing",
    label: "Roofing & Restoration",
    sampleBusinessName: "Summit Shield Roofing",
    avgJobValueUsd: 4500,
    businessHours: "Mon-Sat 7:30 AM - 7:00 PM",
    greetingTemplate: (biz) =>
      `Hi! Sorry we missed your call at ${biz}. Need a free storm/leak roof inspection or replacement estimate? Reply here and we'll lock in a free inspection slot.`,
    services: [
      { name: "Free Roof & Storm Damage Inspection", priceRange: "$0 (Free drone + photo report)" },
      { name: "Emergency Roof Leak Repair", priceRange: "$450 - $1,500" },
      { name: "Full Roof Replacement", priceRange: "$8,500 - $18,000 (insurance help available)" },
    ],
    faqs: [
      { q: "Do you work with homeowner's insurance?", a: "Yes, we document storm/hail damage and work directly with your adjuster." },
    ],
    availableSlots: [
      "Tomorrow at 9:30 AM",
      "Tomorrow at 2:00 PM",
      "Friday at 10:00 AM",
    ],
    sampleCustomerPrompts: [
      "We had hail last night and spotted a ceiling water stain",
      "Looking for a free roof replacement estimate",
    ],
  },
  medspa: {
    key: "medspa",
    label: "Med-Spa & Aesthetics",
    sampleBusinessName: "Lumina MedSpa & Laser",
    avgJobValueUsd: 750,
    businessHours: "Tue-Sat 9:00 AM - 6:30 PM",
    greetingTemplate: (biz) =>
      `Hi! Sorry we missed your call at ${biz} — we're currently with a client. Interested in Botox, HydraFacial, laser hair removal, or a free consult? Reply here to grab an opening!`,
    services: [
      { name: "Botox / Dysport Treatment", priceRange: "$12/unit (avg $300 - $550)" },
      { name: "Signature HydraFacial", priceRange: "$199 - $275" },
      { name: "Laser Hair Removal Package", priceRange: "$450 - $1,800" },
    ],
    faqs: [
      { q: "Do you offer free consultations?", a: "Yes! Every new client gets a complimentary skin & treatment consult." },
    ],
    availableSlots: [
      "Tomorrow at 11:00 AM",
      "Tomorrow at 3:30 PM",
      "Friday at 1:00 PM",
    ],
    sampleCustomerPrompts: [
      "How much is Botox and do you have anything tomorrow afternoon?",
      "I'd love to book a HydraFacial this week",
    ],
  },
};

export function getNichePreset(niche?: string | null): NichePreset {
  if (!niche) return NICHE_PRESETS.dental;
  const normalized = niche.toLowerCase().trim() as NicheKey;
  return NICHE_PRESETS[normalized] ?? NICHE_PRESETS.dental;
}

export interface RoiMetrics {
  missedCallsPerMonth: number;
  estimatedRecoveredLeads: number;
  monthlyRecoveredRevenueUsd: number;
  annualRecoveredRevenueUsd: number;
  roiMultiple: number;
}

export function calculateMissedCallRoi(params: {
  missedCallsPerWeek: number;
  avgJobValueUsd: number;
  recoveryConversionRate?: number;
  monthlyPlanPriceUsd?: number;
}): RoiMetrics {
  const rate = params.recoveryConversionRate ?? 0.35; // Conservative 35% of missed callers convert when texted in <5s
  const planPrice = params.monthlyPlanPriceUsd ?? 497;
  const missedCallsPerMonth = Math.round(params.missedCallsPerWeek * 4.33);
  const estimatedRecoveredLeads = Math.max(1, Math.round(missedCallsPerMonth * rate));
  const monthlyRecoveredRevenueUsd = estimatedRecoveredLeads * params.avgJobValueUsd;
  const annualRecoveredRevenueUsd = monthlyRecoveredRevenueUsd * 12;
  const roiMultiple = Number((monthlyRecoveredRevenueUsd / Math.max(1, planPrice)).toFixed(1));

  return {
    missedCallsPerMonth,
    estimatedRecoveredLeads,
    monthlyRecoveredRevenueUsd,
    annualRecoveredRevenueUsd,
    roiMultiple,
  };
}
