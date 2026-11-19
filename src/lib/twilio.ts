import crypto from "node:crypto";

export const MISSED_CALL_STATUSES = new Set(["no-answer", "busy", "failed", "canceled", "missed-demo"]);

export function isMissedCallStatus(status: string | null | undefined): boolean {
  if (!status) return false;
  return MISSED_CALL_STATUSES.has(status.toLowerCase().trim());
}

export function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function buildSmsTwiml(messageBody: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<Response><Message>${escapeXml(messageBody)}</Message></Response>`;
}

export function buildEmptyTwiml(): string {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<Response></Response>`;
}

export function verifyTwilioSignature(params: {
  authToken: string;
  twilioSignature: string | null;
  url: string;
  formParams: Record<string, string>;
}): boolean {
  if (!params.twilioSignature) return false;
  const sortedKeys = Object.keys(params.formParams).sort();
  let data = params.url;
  for (const key of sortedKeys) {
    data += key + params.formParams[key];
  }
  const expected = crypto
    .createHmac("sha1", params.authToken)
    .update(Buffer.from(data, "utf-8"))
    .digest("base64");

  const expectedBuf = Buffer.from(expected);
  const actualBuf = Buffer.from(params.twilioSignature);
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export async function sendTwilioSms(params: {
  to: string;
  from?: string | null;
  body: string;
}): Promise<{ delivered: boolean; mode: "twilio" | "simulated"; sid?: string; error?: string }> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const authToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const fromNumber = params.from?.trim() || process.env.TWILIO_PHONE_NUMBER?.trim();

  if (!accountSid || !authToken || !fromNumber) {
    return {
      delivered: true,
      mode: "simulated",
      sid: `SIM_${Date.now()}`,
    };
  }

  try {
    const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(accountSid)}/Messages.json`;
    const form = new URLSearchParams({
      To: params.to,
      From: fromNumber,
      Body: params.body,
    });

    const authHeader = Buffer.from(`${accountSid}:${authToken}`).toString("base64");
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form.toString(),
    });

    const data = await response.json();
    if (!response.ok) {
      return {
        delivered: false,
        mode: "twilio",
        error: data?.message ?? `Twilio HTTP ${response.status}`,
      };
    }

    return {
      delivered: true,
      mode: "twilio",
      sid: data?.sid,
    };
  } catch (error) {
    return {
      delivered: false,
      mode: "twilio",
      error: error instanceof Error ? error.message : "Unknown Twilio error",
    };
  }
}
