import { describe, expect, it } from "vitest";
import {
  computeAdminSessionToken,
  isProtectedPath,
  verifyAdminSessionCookie,
} from "@/lib/admin-auth";

describe("Production Admin Passcode Auth", () => {
  it("protects admin dashboard, outreach, and private APIs while keeping demo & webhooks public", () => {
    expect(isProtectedPath("/dashboard")).toBe(true);
    expect(isProtectedPath("/dashboard/settings")).toBe(true);
    expect(isProtectedPath("/outreach")).toBe(true);
    expect(isProtectedPath("/api/businesses")).toBe(true);
    expect(isProtectedPath("/api/leads")).toBe(true);
    expect(isProtectedPath("/api/availability")).toBe(true);

    // Must remain public for US prospects & Twilio
    expect(isProtectedPath("/")).toBe(false);
    expect(isProtectedPath("/demo")).toBe(false);
    expect(isProtectedPath("/login")).toBe(false);
    expect(isProtectedPath("/api/demo/simulate")).toBe(false);
    expect(isProtectedPath("/api/health")).toBe(false);
    expect(isProtectedPath("/api/admin/auth")).toBe(false);
    expect(isProtectedPath("/api/webhooks/twilio/voice")).toBe(false);
    expect(isProtectedPath("/api/webhooks/twilio/sms")).toBe(false);
  });

  it("derives and verifies deterministic SHA-256 session tokens", async () => {
    const passcode = "super-secret-founder-pass-2026";
    const token = await computeAdminSessionToken(passcode);

    expect(token).toMatch(/^[a-f0-9]{64}$/);
    expect(await verifyAdminSessionCookie(token, passcode)).toBe(true);
    expect(await verifyAdminSessionCookie(token, "wrong-passcode")).toBe(false);
    expect(await verifyAdminSessionCookie(undefined, passcode)).toBe(false);
  });
});
