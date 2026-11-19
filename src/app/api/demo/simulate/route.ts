import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { runRecoveryAgent } from "@/lib/ai/recovery-agent";
import { getNichePreset } from "@/lib/niche-presets";

const DemoRequestSchema = z.object({
  action: z.enum(["missed_call", "reply"]),
  businessName: z.string().min(1).max(120),
  niche: z.string().default("dental"),
  avgJobValueUsd: z.number().int().min(50).max(50000).optional(),
  incomingMessage: z.string().max(1000).optional(),
  history: z
    .array(
      z.object({
        direction: z.enum(["outbound", "inbound"]),
        body: z.string(),
      })
    )
    .default([]),
  currentLead: z
    .object({
      callerName: z.string().nullable().optional(),
      serviceNeeded: z.string().nullable().optional(),
      urgency: z.string().nullable().optional(),
      status: z.string().nullable().optional(),
    })
    .default({}),
});

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = DemoRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid demo payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { action, businessName, niche, avgJobValueUsd, incomingMessage, history, currentLead } =
      parsed.data;
    const preset = getNichePreset(niche);
    const jobVal = avgJobValueUsd ?? preset.avgJobValueUsd;

    if (action === "missed_call") {
      const greeting = preset.greetingTemplate(businessName.trim());
      return NextResponse.json({
        ok: true,
        replyText: greeting,
        responseTimeSeconds: 3.2,
        provider: process.env.GEMINI_API_KEY
          ? "gemini"
          : process.env.OPENAI_API_KEY
            ? "openai"
            : "simulator",
        preset: {
          label: preset.label,
          avgJobValueUsd: jobVal,
          availableSlots: preset.availableSlots,
          sampleCustomerPrompts: preset.sampleCustomerPrompts,
        },
      });
    }

    if (!incomingMessage?.trim()) {
      return NextResponse.json({ error: "incomingMessage is required for reply" }, { status: 400 });
    }

    const decision = await runRecoveryAgent({
      business: {
        name: businessName.trim(),
        niche: preset.key,
        businessHours: preset.businessHours,
        avgJobValueUsd: jobVal,
        services: preset.services,
        faqs: preset.faqs,
        availableSlots: preset.availableSlots,
      },
      history,
      incomingMessage: incomingMessage.trim(),
      currentLead,
    });

    return NextResponse.json({
      ok: true,
      decision,
      recoveredValueUsd: decision.bookingConfirmed ? jobVal : 0,
    });
  } catch (error) {
    console.error("Demo simulation error:", error);
    return NextResponse.json({ error: "Failed to simulate AI recovery" }, { status: 500 });
  }
}
