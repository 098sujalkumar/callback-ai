import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  isProtectedPath,
  verifyAdminSessionCookie,
} from "@/lib/admin-auth";

export async function middleware(req: NextRequest) {
  const passcode = process.env.ADMIN_PASSCODE?.trim();
  // Local dev / unlocked mode when ADMIN_PASSCODE is unset
  if (!passcode) {
    return NextResponse.next();
  }

  const { pathname } = req.nextUrl;
  if (!isProtectedPath(pathname)) {
    return NextResponse.next();
  }

  const cookie = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  const valid = await verifyAdminSessionCookie(cookie, passcode);
  if (valid) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized — admin login required" }, { status: 401 });
  }

  const loginUrl = new URL("/login", req.url);
  loginUrl.searchParams.set("next", pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/outreach/:path*",
    "/api/businesses/:path*",
    "/api/leads/:path*",
    "/api/availability/:path*",
  ],
};
