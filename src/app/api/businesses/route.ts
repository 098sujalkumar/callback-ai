import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getNichePreset } from "@/lib/niche-presets";

const CreateBusinessSchema = z.object({
  name: z.string().min(2).max(120),
  niche: z.enum(["dental", "hvac", "plumbing", "roofing", "medspa"]).default("dental"),
  ownerEmail: z.string().email(),
  ownerPhone: z.string().optional(),
  phone: z.string().optional(),
  avgJobValueUsd: z.number().int().min(50).max(50000).optional(),
  businessHours: z.string().optional(),
  calendarUrl: z.string().optional(),
});

const UpdateBusinessSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(2).max(120).optional(),
  niche: z.enum(["dental", "hvac", "plumbing", "roofing", "medspa"]).optional(),
  phone: z.string().nullable().optional(),
  ownerEmail: z.string().email().optional(),
  ownerPhone: z.string().nullable().optional(),
  avgJobValueUsd: z.number().int().min(50).max(50000).optional(),
  businessHours: z.string().min(2).max(200).optional(),
  greetingText: z.string().min(10).max(600).optional(),
  calendarUrl: z.string().nullable().optional(),
  timezone: z.string().min(2).max(80).optional(),
  workDaysJson: z.string().optional(),
  openHour: z.number().int().min(0).max(22).optional(),
  closeHour: z.number().int().min(1).max(24).optional(),
  slotDurationMin: z.number().int().min(15).max(240).optional(),
  calendarProvider: z.enum(["builtin", "ics", "calcom"]).optional(),
  icsFeedUrl: z.string().nullable().optional(),
  calcomApiKey: z.string().nullable().optional(),
  calcomEventTypeId: z.number().int().nullable().optional(),
});

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48) +
    "-" +
    Math.random().toString(36).slice(2, 6)
  );
}

export async function GET() {
  try {
    const businesses = await prisma.business.findMany({
      orderBy: { createdAt: "asc" },
      include: {
        _count: {
          select: {
            callLogs: true,
            leads: true,
            appointments: { where: { status: "confirmed" } },
          },
        },
        leads: {
          select: {
            status: true,
            estimatedValue: true,
          },
        },
      },
    });

    const enriched = businesses.map((biz) => {
      const bookedLeads = biz.leads.filter((l) => l.status === "booked");
      const recoveredRevenueUsd = bookedLeads.reduce(
        (sum, l) => sum + (l.estimatedValue || biz.avgJobValueUsd),
        0
      );
      return {
        id: biz.id,
        slug: biz.slug,
        name: biz.name,
        niche: biz.niche,
        phone: biz.phone,
        ownerEmail: biz.ownerEmail,
        ownerPhone: biz.ownerPhone,
        avgJobValueUsd: biz.avgJobValueUsd,
        businessHours: biz.businessHours,
        greetingText: biz.greetingText,
        calendarUrl: biz.calendarUrl,
        timezone: biz.timezone,
        workDaysJson: biz.workDaysJson,
        openHour: biz.openHour,
        closeHour: biz.closeHour,
        slotDurationMin: biz.slotDurationMin,
        calendarProvider: biz.calendarProvider,
        icsFeedUrl: biz.icsFeedUrl,
        hasCalcomApiKey: Boolean(biz.calcomApiKey),
        calcomEventTypeId: biz.calcomEventTypeId,
        services: JSON.parse(biz.servicesJson),
        faqs: JSON.parse(biz.faqJson),
        stats: {
          missedCalls: biz._count.callLogs,
          totalLeads: biz._count.leads,
          bookedAppointments: biz._count.appointments,
          recoveredRevenueUsd,
        },
      };
    });

    return NextResponse.json({ businesses: enriched });
  } catch (error) {
    console.error("GET /api/businesses error:", error);
    return NextResponse.json({ error: "Failed to load businesses" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = CreateBusinessSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid business input", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const preset = getNichePreset(parsed.data.niche);
    const business = await prisma.business.create({
      data: {
        slug: slugify(parsed.data.name),
        name: parsed.data.name,
        niche: preset.key,
        ownerEmail: parsed.data.ownerEmail,
        ownerPhone: parsed.data.ownerPhone ?? null,
        phone: parsed.data.phone ?? null,
        avgJobValueUsd: parsed.data.avgJobValueUsd ?? preset.avgJobValueUsd,
        businessHours: parsed.data.businessHours ?? preset.businessHours,
        servicesJson: JSON.stringify(preset.services),
        faqJson: JSON.stringify(preset.faqs),
        greetingText: preset.greetingTemplate(parsed.data.name),
        calendarUrl: parsed.data.calendarUrl ?? null,
      },
    });

    return NextResponse.json({ business }, { status: 201 });
  } catch (error) {
    console.error("POST /api/businesses error:", error);
    return NextResponse.json({ error: "Failed to create business" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = UpdateBusinessSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid update input", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { id, ...updates } = parsed.data;
    // Do not wipe an existing Cal.com API key if caller leaves the password field empty
    if (updates.calcomApiKey === "") {
      delete updates.calcomApiKey;
    }

    const business = await prisma.business.update({
      where: { id },
      data: updates,
    });

    return NextResponse.json({ business });
  } catch (error) {
    console.error("PATCH /api/businesses error:", error);
    return NextResponse.json({ error: "Failed to update business" }, { status: 500 });
  }
}
