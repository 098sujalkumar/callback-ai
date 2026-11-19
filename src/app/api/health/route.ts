import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  let dbConnected = false;
  let businessCount = 0;

  try {
    businessCount = await prisma.business.count();
    dbConnected = true;
  } catch {
    dbConnected = false;
  }

  const aiProvider = process.env.GEMINI_API_KEY?.trim()
    ? "gemini"
    : process.env.OPENAI_API_KEY?.trim()
      ? "openai"
      : "simulator";

  const twilioMode =
    process.env.TWILIO_ACCOUNT_SID?.trim() && process.env.TWILIO_AUTH_TOKEN?.trim()
      ? "live"
      : "simulated";

  return NextResponse.json(
    {
      ok: dbConnected,
      service: "callback-ai",
      dbConnected,
      businessCount,
      aiProvider,
      twilioMode,
      adminProtected: Boolean(process.env.ADMIN_PASSCODE?.trim()),
      timestamp: new Date().toISOString(),
    },
    { status: dbConnected ? 200 : 503 }
  );
}
