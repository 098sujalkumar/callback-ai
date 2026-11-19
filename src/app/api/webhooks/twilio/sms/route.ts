import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { runRecoveryAgent } from "@/lib/ai/recovery-agent";
import { getAvailableSlots, reserveSlotAtomically } from "@/lib/calendar/availability";
import { getNichePreset, type FaqItem, type ServiceItem } from "@/lib/niche-presets";
import { buildSmsTwiml, verifyTwilioSignature } from "@/lib/twilio";

async function parsePayload(req: NextRequest): Promise<Record<string, string>> {
  const contentType = req.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const json = (await req.json()) as Record<string, unknown>;
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(json)) {
      if (v !== undefined && v !== null) out[k] = String(v);
    }
    return out;
  }
  const form = await req.formData();
  const out: Record<string, string> = {};
  for (const [k, v] of form.entries()) {
    out[k] = String(v);
  }
  return out;
}

export async function POST(req: NextRequest) {
  try {
    const params = await parsePayload(req);
    const authToken = process.env.TWILIO_AUTH_TOKEN?.trim();
    const isSimulated = req.headers.get("x-callbackai-simulate") === "true";

    if (authToken && !isSimulated) {
      const sig = req.headers.get("x-twilio-signature");
      const valid = verifyTwilioSignature({
        authToken,
        twilioSignature: sig,
        url: req.url,
        formParams: params,
      });
      if (!valid) {
        return NextResponse.json({ error: "Invalid Twilio signature" }, { status: 403 });
      }
    }

    const fromPhone = params.From || params.from || "+15125550999";
    const toPhone = params.To || params.to || "";
    const body = (params.Body || params.body || "").trim();
    const businessSlug = params.businessSlug || req.nextUrl.searchParams.get("business");

    if (!body) {
      return NextResponse.json({ error: "Missing SMS body" }, { status: 400 });
    }

    let business = businessSlug
      ? await prisma.business.findUnique({ where: { slug: businessSlug } })
      : null;

    if (!business && toPhone) {
      business = await prisma.business.findFirst({ where: { phone: toPhone } });
    }
    if (!business) {
      business = await prisma.business.findFirst({ orderBy: { createdAt: "asc" } });
    }
    if (!business) {
      return NextResponse.json({ error: "No business configured" }, { status: 404 });
    }

    let lead = await prisma.lead.findFirst({
      where: { businessId: business.id, callerPhone: fromPhone },
      include: { messages: { orderBy: { createdAt: "asc" } } },
      orderBy: { createdAt: "desc" },
    });

    if (!lead) {
      lead = await prisma.lead.create({
        data: {
          businessId: business.id,
          callerPhone: fromPhone,
          status: "qualifying",
          estimatedValue: business.avgJobValueUsd,
        },
        include: { messages: { orderBy: { createdAt: "asc" } } },
      });
    }

    const history = lead.messages.map((m) => ({
      direction: m.direction as "outbound" | "inbound",
      body: m.body,
    }));

    // Save inbound message
    await prisma.message.create({
      data: {
        leadId: lead.id,
        direction: "inbound",
        body,
        channel: isSimulated ? "demo" : "sms",
      },
    });

    const preset = getNichePreset(business.niche);
    let services: ServiceItem[] = preset.services;
    let faqs: FaqItem[] = preset.faqs;
    try {
      services = JSON.parse(business.servicesJson) as ServiceItem[];
    } catch {
      services = preset.services;
    }
    try {
      faqs = JSON.parse(business.faqJson) as FaqItem[];
    } catch {
      faqs = preset.faqs;
    }

    // Fetch LIVE verified free slots (DB schedule - booked appointments - .ics busy / Cal.com API)
    const liveSlots = await getAvailableSlots(business, { limit: 6 });
    const slotLabels =
      liveSlots.length > 0 ? liveSlots.map((s) => s.label) : preset.availableSlots;

    const decision = await runRecoveryAgent({
      business: {
        name: business.name,
        niche: business.niche,
        businessHours: business.businessHours,
        avgJobValueUsd: business.avgJobValueUsd,
        services,
        faqs,
        availableSlots: slotLabels,
      },
      history,
      incomingMessage: body,
      currentLead: {
        callerName: lead.callerName,
        serviceNeeded: lead.serviceNeeded,
        urgency: lead.urgency,
        status: lead.status,
      },
    });

    let finalReplyText = decision.replyText;
    let finalNextStatus = decision.nextStatus;
    let appointment = null;
    let doubleBookPrevented = false;

    if (decision.bookingConfirmed) {
      const matchedSlot = liveSlots.find((s) => s.label === decision.bookingConfirmed?.slot);
      const reservation = await reserveSlotAtomically({
        business,
        leadId: lead.id,
        customerName: decision.bookingConfirmed.customerName,
        customerPhone: lead.callerPhone,
        service: decision.bookingConfirmed.service,
        slotLabel: decision.bookingConfirmed.slot,
        startIso: matchedSlot?.startIso ?? null,
        status: "confirmed",
      });

      if (reservation.ok) {
        appointment = reservation.appointment;
      } else {
        // Race condition caught — slot was just taken! Offer next verified open slots instead.
        doubleBookPrevented = true;
        finalNextStatus = "qualifying";
        const next1 = reservation.nextAvailableSlots[0]?.label ?? preset.availableSlots[0];
        const next2 = reservation.nextAvailableSlots[1]?.label ?? preset.availableSlots[1];
        finalReplyText = `So sorry — ${decision.bookingConfirmed.slot} was just claimed by another caller! Our next open slots are: (1) ${next1} or (2) ${next2}. Which works best?`;
      }
    }

    await prisma.lead.update({
      where: { id: lead.id },
      data: {
        callerName: decision.extractedName ?? lead.callerName,
        serviceNeeded: decision.extractedService ?? lead.serviceNeeded,
        urgency: decision.urgency,
        status: finalNextStatus,
        estimatedValue: business.avgJobValueUsd,
      },
    });

    await prisma.message.create({
      data: {
        leadId: lead.id,
        direction: "outbound",
        body: finalReplyText,
        channel: isSimulated ? "demo" : "sms",
      },
    });

    const wantsJson = (req.headers.get("accept") ?? "").includes("application/json");
    if (wantsJson) {
      return NextResponse.json({
        ok: true,
        leadId: lead.id,
        decision: { ...decision, replyText: finalReplyText, nextStatus: finalNextStatus },
        appointment,
        doubleBookPrevented,
        availableSlotsOffered: liveSlots.slice(0, 3),
      });
    }

    return new NextResponse(buildSmsTwiml(finalReplyText), {
      status: 200,
      headers: { "Content-Type": "text/xml" },
    });
  } catch (error) {
    console.error("Twilio SMS webhook error:", error);
    return NextResponse.json({ error: "SMS webhook failed" }, { status: 500 });
  }
}
