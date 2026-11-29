import createMiddleware from "next-intl/middleware";
import { type NextRequest, NextResponse } from "next/server";

import { routing } from "./i18n/routing";
import { SESSION_COOKIE } from "./utils/session";

const intlMiddleware = createMiddleware(routing);

const AUTH_PAGES = ["/signin", "/signup"];

/**
 * Route guard. It only checks that a session cookie is present, to redirect
 * early; the backend is what actually validates the token on every API call
 * (an invalid cookie is cleared and the user sent back to sign in).
 */
export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const signedIn = request.cookies.has(SESSION_COOKIE);

  if (pathname === "/") {
    if (signedIn) {
      return NextResponse.redirect(new URL("/security", request.url));
    }
    return NextResponse.redirect(new URL("/landing", request.url));
  }

  const isProtected = pathname === "/security" || pathname.startsWith("/security/");

  if (isProtected && !signedIn) {
    return NextResponse.redirect(new URL("/signin", request.url));
  }
  if (AUTH_PAGES.includes(pathname) && signedIn) {
    return NextResponse.redirect(new URL("/security", request.url));
  }
  return intlMiddleware(request);
}

export const config = {
  // `[.]` rather than an escaped dot: no backslash to get lost in a string literal.
  matcher: ["/((?!api/|_next|_vercel|.*[.].*).*)"],
};
