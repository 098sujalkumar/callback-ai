import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import { calculateMissedCallRoi, getNichePreset } from "@/lib/niche-presets";
import {
  buildSmsTwiml,
  isMissedCallStatus,
  verifyTwilioSignature,
} from "@/lib/twilio";

describe("ROI Calculator & Niche Presets", () => {
  it("computes conservative monthly & annual recovered USD revenue", () => {
    const roi = calculateMissedCallRoi({
      missedCallsPerWeek: 12,
      avgJobValueUsd: 850,
      recoveryConversionRate: 0.35,
      monthlyPlanPriceUsd: 497,
    });

    expect(roi.missedCallsPerMonth).toBe(52);
    expect(roi.estimatedRecoveredLeads).toBe(18);
    expect(roi.monthlyRecoveredRevenueUsd).toBe(15300);
    expect(roi.annualRecoveredRevenueUsd).toBe(183600);
    expect(roi.roiMultiple).toBeGreaterThan(25);
  });

  it("falls back to dental preset for unknown niche", () => {
    expect(getNichePreset("unknown-industry").key).toBe("dental");
    expect(getNichePreset("hvac").key).toBe("hvac");
  });
});

describe("Twilio Utilities", () => {
  it("correctly classifies missed call statuses", () => {
    expect(isMissedCallStatus("no-answer")).toBe(true);
    expect(isMissedCallStatus("busy")).toBe(true);
    expect(isMissedCallStatus("failed")).toBe(true);
    expect(isMissedCallStatus("completed")).toBe(false);
    expect(isMissedCallStatus(null)).toBe(false);
  });

  it("escapes XML special characters in TwiML SMS response", () => {
    const xml = buildSmsTwiml("Austin Smile & Co <Dental> \"100%\"");
    expect(xml).toContain("Austin Smile &amp; Co &lt;Dental&gt; &quot;100%&quot;");
    expect(xml).toContain("<Response><Message>");
  });

  it("verifies valid Twilio HMAC-SHA1 request signatures", () => {
    const authToken = "test_secret_token_123";
    const url = "https://example.com/api/webhooks/twilio/sms";
    const formParams = { Body: "Hello", From: "+15125550100" };
    const payload = url + "BodyHelloFrom+15125550100";
    const sig = crypto
      .createHmac("sha1", authToken)
      .update(Buffer.from(payload, "utf-8"))
      .digest("base64");

    expect(
      verifyTwilioSignature({
        authToken,
        twilioSignature: sig,
        url,
        formParams,
      })
    ).toBe(true);

    expect(
      verifyTwilioSignature({
        authToken,
        twilioSignature: "invalid_signature",
        url,
        formParams,
      })
    ).toBe(false);
  });
});
