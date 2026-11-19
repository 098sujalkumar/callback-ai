import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sendTwilioSms } from "@/lib/twilio";

const OwnerReplySchema = z.object({
  leadId: z.string().min(1),
  body: z.string().min(1).max(1000),
});

export async function GET(req: NextRequest) {
  try {
    const businessId = req.nextUrl.searchParams.get("businessId");

    const leads = await prisma.lead.findMany({
      where: businessId ? { businessId } : undefined,
      orderBy: { updatedAt: "desc" },
      include: {
        business: {
          select: { id: true, name: true, slug: true, niche: true, avgJobValueUsd: true },
        },
        messages: {
          orderBy: { createdAt: "asc" },
        },
        appointments: {
          orderBy: { createdAt: "desc" },
        },
      },
    });

    return NextResponse.json({ leads });
  } catch (error) {
    console.error("GET /api/leads error:", error);
    return NextResponse.json({ error: "Failed to load leads" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = OwnerReplySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid reply payload", details: parsed.error.flatten() }, { status: 400 });
    }

    const lead = await prisma.lead.findUnique({
      where: { id: parsed.data.leadId },
      include: { business: true },
    });

    if (!lead) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    const smsResult = await sendTwilioSms({
      to: lead.callerPhone,
      from: lead.business.phone,
      body: parsed.data.body.trim(),
    });

    const message = await prisma.message.create({
      data: {
        leadId: lead.id,
        direction: "outbound",
        body: parsed.data.body.trim(),
        channel: smsResult.mode === "twilio" ? "sms" : "demo",
      },
    });

    await prisma.lead.update({
      where: { id: lead.id },
      data: { status: lead.status === "booked" ? "booked" : "handed_off" },
    });

    return NextResponse.json({ ok: true, message, smsMode: smsResult.mode }, { status: 201 });
  } catch (error) {
    console.error("POST /api/leads error:", error);
    return NextResponse.json({ error: "Failed to send manual reply" }, { status: 500 });
  }
}
