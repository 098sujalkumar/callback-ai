export const ADMIN_COOKIE_NAME = "callbackai_admin_session";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/outreach",
  "/api/businesses",
  "/api/leads",
  "/api/availability",
];

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

/**
 * Edge-compatible SHA-256 session token derivation from ADMIN_PASSCODE.
 */
export async function computeAdminSessionToken(passcode: string): Promise<string> {
  const data = new TextEncoder().encode(`callbackai:v1:${passcode}`);
  const hashBuf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function verifyAdminSessionCookie(
  cookieValue: string | undefined | null,
  passcode: string
): Promise<boolean> {
  if (!cookieValue) return false;
  const expected = await computeAdminSessionToken(passcode);
  if (cookieValue.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= cookieValue.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}
