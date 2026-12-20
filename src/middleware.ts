import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Public routes that never require authentication
  const isPublicRoute =
    pathname.startsWith("/login") ||
    pathname === "/su2026-winners" ||
    pathname.startsWith("/su2026-winners/") ||
    pathname === "/m" ||
    pathname.startsWith("/m/") ||
    pathname.startsWith("/display") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon.ico") ||
    pathname.startsWith("/images") ||
    pathname.startsWith("/icons");

  if (isPublicRoute) {
    return NextResponse.next();
  }

  // Check for session cookie
  const sessionCookie = request.cookies.get("bsu_auth_session")?.value;

  if (!sessionCookie) {
    const loginUrl = new URL("/login", request.url);
    if (pathname !== "/") {
      loginUrl.searchParams.set("error", "unauthenticated");
    }
    return NextResponse.redirect(loginUrl);
  }

  try {
    const user = JSON.parse(sessionCookie);
    if (user.account_status === "INACTIVE") {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("error", "account_inactive");
      return NextResponse.redirect(loginUrl);
    }
    if (user.account_status === "SUSPENDED") {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("error", "account_suspended");
      return NextResponse.redirect(loginUrl);
    }
  } catch {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("error", "unauthenticated");
    return NextResponse.redirect(loginUrl);
  }

  if (pathname === "/") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
  ],
};
