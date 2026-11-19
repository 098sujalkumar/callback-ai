import { getNichePreset, type FaqItem, type ServiceItem } from "@/lib/niche-presets";

export interface ConversationMessage {
  direction: "outbound" | "inbound";
  body: string;
}

export interface BusinessContext {
  name: string;
  niche: string;
  businessHours: string;
  avgJobValueUsd: number;
  services: ServiceItem[];
  faqs: FaqItem[];
  availableSlots: string[];
}

export interface LeadState {
  callerName?: string | null;
  serviceNeeded?: string | null;
  urgency?: string | null;
  status?: string | null;
}

export interface AgentDecision {
  replyText: string;
  extractedName?: string;
  extractedService?: string;
  urgency: "emergency" | "soon" | "normal";
  bookingConfirmed?: {
    customerName: string;
    service: string;
    slot: string;
  };
  nextStatus: "qualifying" | "booked" | "handed_off";
  provider: "gemini" | "openai" | "simulator";
}

function detectUrgency(text: string): "emergency" | "soon" | "normal" {
  const lower = text.toLowerCase();
  if (
    /(emergenc|asap|urgent|pain|hurt|bleed|broken|leak|flood|burst|no cool|warm air|94|95|98|100|today|right now)/i.test(
      lower
    )
  ) {
    return "emergency";
  }
  if (/(tomorrow|this week|soon|quick)/i.test(lower)) {
    return "soon";
  }
  return "normal";
}

function extractNameFromText(text: string): string | undefined {
  const patterns = [
    /(?:my name is|i'm|i am|this is|call me)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/i,
    /^([A-Z][a-z]{2,15}(?:\s+[A-Z][a-z]{2,15})?)[,.!]?$/,
  ];
  for (const regex of patterns) {
    const match = text.trim().match(regex);
    if (match?.[1]) {
      const candidate = match[1].trim();
      const blacklist = new Set([
        "yes",
        "yeah",
        "sure",
        "ok",
        "okay",
        "thanks",
        "tomorrow",
        "today",
        "morning",
        "afternoon",
        "hello",
        "hi",
        "hey",
        "please",
      ]);
      if (!blacklist.has(candidate.toLowerCase())) {
        return candidate
          .split(/\s+/)
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
          .join(" ");
      }
    }
  }
  return undefined;
}

function extractPreviouslyOfferedSlots(history: ConversationMessage[]): string[] {
  const lastOutboundWithOptions = [...history]
    .reverse()
    .find((m) => m.direction === "outbound" && /\(1\)\s+.+?\s+or\s+\(2\)\s+/.test(m.body));
  if (!lastOutboundWithOptions) return [];
  const match = lastOutboundWithOptions.body.match(/\(1\)\s+([^.?]+?)\s+or\s+\(2\)\s+([^.?]+)/);
  if (!match) return [];
  return [match[1].trim(), match[2].trim()];
}

function matchSlotFromText(text: string, availableSlots: string[]): string | undefined {
  const lower = text.toLowerCase();
  for (let i = 0; i < availableSlots.length; i++) {
    const slot = availableSlots[i];
    const slotLower = slot.toLowerCase();
    // Match by number ("1", "first", "option 1") or time fragment ("10", "2:30", "4:00", "today", "tomorrow")
    if (
      lower.includes(slotLower) ||
      (i === 0 && /\b(1|first|option 1)\b/.test(lower)) ||
      (i === 1 && /\b(2|second|option 2)\b/.test(lower)) ||
      (i === 2 && /\b(3|third|option 3)\b/.test(lower))
    ) {
      return slot;
    }
    const timeMatch = slotLower.match(/\d{1,2}(?::\d{2})?\s*(?:am|pm)/);
    if (timeMatch && lower.includes(timeMatch[0].replace(/\s+/g, ""))) {
      return slot;
    }
    if (timeMatch && lower.includes(timeMatch[0])) {
      return slot;
    }
  }
  if (/(works|book it|confirm|sounds good|yes please|let's do|that works|lock it in)/i.test(lower)) {
    return availableSlots[0];
  }
  if (/morning/i.test(lower)) {
    return availableSlots.find((s) => /am/i.test(s)) ?? availableSlots[0];
  }
  if (/afternoon|evening/i.test(lower)) {
    return availableSlots.find((s) => /pm/i.test(s)) ?? availableSlots[1] ?? availableSlots[0];
  }
  return undefined;
}

function inferServiceFromText(text: string, services: ServiceItem[], niche: string): string | undefined {
  const lower = text.toLowerCase();
  for (const svc of services) {
    const keywords = svc.name
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((k) => k.length >= 4 && !["with", "from", "free", "your"].includes(k));
    if (keywords.some((k) => lower.includes(k))) {
      return svc.name;
    }
  }
  // Niche keyword shortcuts
  if (niche === "dental") {
    if (/(tooth|molar|pain|ache|hurt|crown|broken)/i.test(lower)) return "Emergency Toothache / Broken Tooth";
    if (/(clean|checkup|exam|hygiene)/i.test(lower)) return "New Patient Exam & Cleaning";
    if (/(whiten)/i.test(lower)) return "Teeth Whitening";
    if (/(invisalign|braces|align)/i.test(lower)) return "Invisalign Consultation";
    if (/(implant)/i.test(lower)) return "Dental Implants / Crowns";
  }
  if (niche === "hvac") {
    if (/(warm|hot|cool|ac|air|not working|broken)/i.test(lower)) return "AC Not Cooling / Emergency Repair";
    if (/(heat|furnace|cold)/i.test(lower)) return "Furnace / Heating Repair";
    if (/(tune|maint|check)/i.test(lower)) return "Seasonal Tune-Up & Inspection";
    if (/(replace|install|new|quote|ton)/i.test(lower)) return "New AC / Heat Pump Installation";
  }
  if (niche === "plumbing") {
    if (/(water heater|hot water)/i.test(lower)) return "Water Heater Repair / Replacement";
    if (/(leak|pipe|burst|flood)/i.test(lower)) return "Emergency Leak / Pipe Burst";
    if (/(clog|drain|backed up|sink|toilet)/i.test(lower)) return "Drain Cleaning / Hydro-Jetting";
  }
  if (niche === "roofing") {
    if (/(hail|storm|inspect|stain)/i.test(lower)) return "Free Roof & Storm Damage Inspection";
    if (/(leak|repair)/i.test(lower)) return "Emergency Roof Leak Repair";
    if (/(replace|new roof|estimate)/i.test(lower)) return "Full Roof Replacement";
  }
  if (niche === "medspa") {
    if (/(botox|dysport|wrinkle)/i.test(lower)) return "Botox / Dysport Treatment";
    if (/(facial|hydra)/i.test(lower)) return "Signature HydraFacial";
    if (/(laser|hair)/i.test(lower)) return "Laser Hair Removal Package";
  }
  return undefined;
}

export function runDeterministicRecoveryAgent(params: {
  business: BusinessContext;
  history: ConversationMessage[];
  incomingMessage: string;
  currentLead: LeadState;
}): AgentDecision {
  const { business, history, incomingMessage, currentLead } = params;
  const preset = getNichePreset(business.niche);
  const slots = business.availableSlots.length > 0 ? business.availableSlots : preset.availableSlots;

  const urgency = detectUrgency(incomingMessage);
  const effectiveUrgency =
    currentLead.urgency === "emergency" || urgency === "emergency"
      ? "emergency"
      : urgency;

  const extractedName = extractNameFromText(incomingMessage) ?? currentLead.callerName ?? undefined;
  const extractedService =
    inferServiceFromText(incomingMessage, business.services, business.niche) ??
    currentLead.serviceNeeded ??
    undefined;

  // Check if they asked an FAQ (insurance, price, licensing)
  const matchedFaq = business.faqs.find((f) => {
    const qWords = f.q
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 4);
    return qWords.some((w) => incomingMessage.toLowerCase().includes(w));
  });

  const previouslyOffered = extractPreviouslyOfferedSlots(history);
  const candidatePool = previouslyOffered.length > 0 ? previouslyOffered : slots;
  const chosenSlot = matchSlotFromText(incomingMessage, candidatePool);
  const alreadyOfferedSlots =
    previouslyOffered.length > 0 ||
    history.some((m) => m.direction === "outbound" && slots.some((s) => m.body.includes(s)));

  // Case 1: Already booked
  if (currentLead.status === "booked") {
    return {
      replyText: `You're all set with ${business.name}! Our team has your booking on the calendar. Text us anytime if you need to reschedule.`,
      extractedName,
      extractedService,
      urgency: effectiveUrgency,
      nextStatus: "booked",
      provider: "simulator",
    };
  }

  // Case 1b: Caller selected a previously offered slot that was JUST taken by someone else!
  if (chosenSlot && previouslyOffered.length > 0 && !slots.includes(chosenSlot)) {
    const next1 = slots[0] ?? preset.availableSlots[0];
    const next2 = slots[1] ?? preset.availableSlots[1];
    return {
      replyText: `So sorry — ${chosenSlot} was just booked a moment ago! Our next open slots are: (1) ${next1} or (2) ${next2}. Would either of those work?`,
      extractedName,
      extractedService,
      urgency: effectiveUrgency,
      nextStatus: "qualifying",
      provider: "simulator",
    };
  }

  // Case 2: They picked a slot AND we have (or can finalize) service + name
  if (chosenSlot && alreadyOfferedSlots) {
    if (!extractedName) {
      return {
        replyText: `Perfect — I'll hold ${chosenSlot} for your ${extractedService ?? "appointment"}. What's your full name so I can lock it in?`,
        extractedService,
        urgency: effectiveUrgency,
        nextStatus: "qualifying",
        provider: "simulator",
      };
    }
    const finalService = extractedService ?? business.services[0]?.name ?? "Consultation";
    return {
      replyText: `Confirmed, ${extractedName}! You're booked at ${business.name} for ${finalService} on ${chosenSlot}. We'll send a reminder text before your visit.`,
      extractedName,
      extractedService: finalService,
      urgency: effectiveUrgency,
      bookingConfirmed: {
        customerName: extractedName,
        service: finalService,
        slot: chosenSlot,
      },
      nextStatus: "booked",
      provider: "simulator",
    };
  }

  // Case 3: We already held a slot in previous outbound message and they just gave their name!
  const lastOutbound = [...history].reverse().find((m) => m.direction === "outbound")?.body ?? "";
  const heldSlotMatch = slots.find((s) => lastOutbound.includes(`hold ${s}`));
  if (heldSlotMatch && extractedName) {
    const finalService = extractedService ?? business.services[0]?.name ?? "Consultation";
    return {
      replyText: `Awesome, ${extractedName}! You're confirmed at ${business.name} for ${finalService} on ${heldSlotMatch}. Our team looks forward to helping you!`,
      extractedName,
      extractedService: finalService,
      urgency: effectiveUrgency,
      bookingConfirmed: {
        customerName: extractedName,
        service: finalService,
        slot: heldSlotMatch,
      },
      nextStatus: "booked",
      provider: "simulator",
    };
  }

  // Case 4: We know the service (or they asked an FAQ) → offer open slots immediately!
  const faqPrefix = matchedFaq ? `${matchedFaq.a} ` : "";
  const urgencyPrefix =
    effectiveUrgency === "emergency"
      ? "We can prioritize getting you taken care of right away. "
      : "";

  if (extractedService) {
    return {
      replyText: `${faqPrefix}${urgencyPrefix}We can help with ${extractedService}! I have openings for: (1) ${slots[0]} or (2) ${slots[1]}. Which works better for you, and what's your name?`,
      extractedName,
      extractedService,
      urgency: effectiveUrgency,
      nextStatus: "qualifying",
      provider: "simulator",
    };
  }

  // Case 5: Need to know what service they want
  const topServices = business.services
    .slice(0, 2)
    .map((s) => s.name)
    .join(" or ");
  return {
    replyText: `${faqPrefix}Happy to help! What can ${business.name} assist you with today (e.g., ${topServices})? We also have openings as soon as ${slots[0]}.`,
    extractedName,
    urgency: effectiveUrgency,
    nextStatus: "qualifying",
    provider: "simulator",
  };
}

function buildSystemPrompt(business: BusinessContext): string {
  const servicesText = business.services
    .map((s) => `- ${s.name}: ${s.priceRange}`)
    .join("\n");
  const faqText = business.faqs.map((f) => `Q: ${f.q}\nA: ${f.a}`).join("\n");

  return `You are the friendly, concise SMS receptionist for "${business.name}" (${business.niche} business).
Business Hours: ${business.businessHours}
Services & Pricing:
${servicesText}

FAQs:
${faqText}

Available Appointment Slots:
${business.availableSlots.map((s, i) => `${i + 1}. ${s}`).join("\n")}

RULES:
1. Keep replyText under 280 characters, natural, warm, and human-sounding (SMS style, no markdown).
2. Always guide the caller toward booking one of the available slots.
3. Only set bookingConfirmed once the customer has confirmed BOTH a specific slot AND given their name.
4. Respond ONLY with strict JSON matching this exact shape:
{
  "replyText": "string",
  "extractedName": "string or null",
  "extractedService": "string or null",
  "urgency": "emergency" | "soon" | "normal",
  "bookingConfirmed": { "customerName": "string", "service": "string", "slot": "string" } | null,
  "nextStatus": "qualifying" | "booked" | "handed_off"
}`;
}

export async function runRecoveryAgent(params: {
  business: BusinessContext;
  history: ConversationMessage[];
  incomingMessage: string;
  currentLead: LeadState;
}): Promise<AgentDecision> {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();

  if (geminiKey) {
    try {
      const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
      const transcript = [
        ...params.history.map((m) => `${m.direction === "outbound" ? "Receptionist" : "Caller"}: ${m.body}`),
        `Caller: ${params.incomingMessage}`,
      ].join("\n");

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: buildSystemPrompt(params.business) }] },
            contents: [{ role: "user", parts: [{ text: `Current lead info: ${JSON.stringify(params.currentLead)}\n\nConversation:\n${transcript}` }] }],
            generationConfig: {
              temperature: 0.3,
              responseMimeType: "application/json",
            },
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        const rawText: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (rawText) {
          const parsed = JSON.parse(rawText);
          if (typeof parsed.replyText === "string" && parsed.replyText.trim().length > 0) {
            return {
              replyText: parsed.replyText.trim(),
              extractedName: parsed.extractedName || params.currentLead.callerName || undefined,
              extractedService: parsed.extractedService || params.currentLead.serviceNeeded || undefined,
              urgency: ["emergency", "soon", "normal"].includes(parsed.urgency) ? parsed.urgency : "normal",
              bookingConfirmed: parsed.bookingConfirmed?.slot ? parsed.bookingConfirmed : undefined,
              nextStatus: ["qualifying", "booked", "handed_off"].includes(parsed.nextStatus)
                ? parsed.nextStatus
                : parsed.bookingConfirmed?.slot
                  ? "booked"
                  : "qualifying",
              provider: "gemini",
            };
          }
        }
      }
    } catch (err) {
      console.warn("Gemini fallback triggered:", err);
    }
  }

  if (openaiKey) {
    try {
      const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.3,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: buildSystemPrompt(params.business) },
            ...params.history.map((m) => ({
              role: m.direction === "outbound" ? "assistant" : "user",
              content: m.body,
            })),
            { role: "user", content: params.incomingMessage },
          ],
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const rawText: string | undefined = data?.choices?.[0]?.message?.content;
        if (rawText) {
          const parsed = JSON.parse(rawText);
          if (typeof parsed.replyText === "string" && parsed.replyText.trim().length > 0) {
            return {
              replyText: parsed.replyText.trim(),
              extractedName: parsed.extractedName || params.currentLead.callerName || undefined,
              extractedService: parsed.extractedService || params.currentLead.serviceNeeded || undefined,
              urgency: ["emergency", "soon", "normal"].includes(parsed.urgency) ? parsed.urgency : "normal",
              bookingConfirmed: parsed.bookingConfirmed?.slot ? parsed.bookingConfirmed : undefined,
              nextStatus: ["qualifying", "booked", "handed_off"].includes(parsed.nextStatus)
                ? parsed.nextStatus
                : parsed.bookingConfirmed?.slot
                  ? "booked"
                  : "qualifying",
              provider: "openai",
            };
          }
        }
      }
    } catch (err) {
      console.warn("OpenAI fallback triggered:", err);
    }
  }

  return runDeterministicRecoveryAgent(params);
}
