import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAvailableSlots, reserveSlotAtomically } from "@/lib/calendar/availability";

const AvailabilityActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("block"),
    businessId: z.string().min(1),
    startIso: z.string().min(1),
    label: z.string().min(1),
    reason: z.string().max(120).optional(),
  }),
  z.object({
    action: z.literal("cancel"),
    appointmentId: z.string().min(1),
  }),
]);

export async function GET(req: NextRequest) {
  try {
    const businessId = req.nextUrl.searchParams.get("businessId");
    const businessSlug = req.nextUrl.searchParams.get("business");

    const business = businessId
      ? await prisma.business.findUnique({ where: { id: businessId } })
      : businessSlug
        ? await prisma.business.findUnique({ where: { slug: businessSlug } })
        : await prisma.business.findFirst({ orderBy: { createdAt: "asc" } });

    if (!business) {
      return NextResponse.json({ error: "Business not found" }, { status: 404 });
    }

    const freeSlots = await getAvailableSlots(business, { limit: 18, daysAhead: 5 });
    const appointments = await prisma.appointment.findMany({
      where: {
        businessId: business.id,
        status: { in: ["confirmed", "blocked"] },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    });

    return NextResponse.json({
      ok: true,
      businessId: business.id,
      timezone: business.timezone,
      calendarProvider: business.calendarProvider,
      freeSlots,
      appointments,
    });
  } catch (error) {
    console.error("GET /api/availability error:", error);
    return NextResponse.json({ error: "Failed to load availability" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = AvailabilityActionSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid availability action", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    if (parsed.data.action === "cancel") {
      const updated = await prisma.appointment.update({
        where: { id: parsed.data.appointmentId },
        data: { status: "cancelled" },
      });
      return NextResponse.json({ ok: true, appointment: updated });
    }

    const business = await prisma.business.findUnique({
      where: { id: parsed.data.businessId },
    });
    if (!business) {
      return NextResponse.json({ error: "Business not found" }, { status: 404 });
    }

    const res = await reserveSlotAtomically({
      business,
      customerName: "Owner Blocked",
      service: parsed.data.reason?.trim() || "Blocked Time",
      slotLabel: parsed.data.label,
      startIso: parsed.data.startIso,
      status: "blocked",
    });

    if (!res.ok) {
      return NextResponse.json({ error: "Slot is already booked or blocked" }, { status: 409 });
    }

    return NextResponse.json({ ok: true, appointment: res.appointment }, { status: 201 });
  } catch (error) {
    console.error("POST /api/availability error:", error);
    return NextResponse.json({ error: "Availability update failed" }, { status: 500 });
  }
}
