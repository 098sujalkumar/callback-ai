import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  buildEmptyTwiml,
  isMissedCallStatus,
  sendTwilioSms,
  verifyTwilioSignature,
} from "@/lib/twilio";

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
    const callStatus = (params.CallStatus || params.DialCallStatus || params.callStatus || "no-answer").toLowerCase();
    const callSid = params.CallSid || params.callSid || undefined;
    const businessSlug = params.businessSlug || req.nextUrl.searchParams.get("business");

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

    const missed = isMissedCallStatus(callStatus);

    const callLog = await prisma.callLog.create({
      data: {
        businessId: business.id,
        fromPhone,
        callStatus,
        twilioSid: callSid,
        autoTexted: missed,
      },
    });

    let leadId: string | null = null;
    let smsResult: Awaited<ReturnType<typeof sendTwilioSms>> | null = null;

    if (missed) {
      let lead = await prisma.lead.findFirst({
        where: { businessId: business.id, callerPhone: fromPhone },
        orderBy: { createdAt: "desc" },
      });

      if (!lead) {
        lead = await prisma.lead.create({
          data: {
            businessId: business.id,
            callerPhone: fromPhone,
            status: "new",
            estimatedValue: business.avgJobValueUsd,
          },
        });
      }

      leadId = lead.id;

      smsResult = await sendTwilioSms({
        to: fromPhone,
        from: business.phone,
        body: business.greetingText,
      });

      await prisma.message.create({
        data: {
          leadId: lead.id,
          direction: "outbound",
          body: business.greetingText,
          channel: smsResult.mode === "twilio" ? "sms" : "demo",
        },
      });
    }

    const wantsJson = (req.headers.get("accept") ?? "").includes("application/json");
    if (wantsJson) {
      return NextResponse.json({
        ok: true,
        business: business.name,
        callLogId: callLog.id,
        missed,
        leadId,
        autoTextSent: Boolean(smsResult?.delivered),
        smsMode: smsResult?.mode ?? null,
        greetingText: missed ? business.greetingText : null,
      });
    }

    return new NextResponse(buildEmptyTwiml(), {
      status: 200,
      headers: { "Content-Type": "text/xml" },
    });
  } catch (error) {
    console.error("Twilio voice webhook error:", error);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
