/**
 * Session cookie shared by the route guard (proxy, edge runtime) and the
 * backend-for-frontend routes. Constants only: this file must stay free of
 * Node-only imports so the proxy can use it.
 *
 * The cookie holds the opaque session token issued by the audit backend
 * (stored there as a SHA-256 hash). It is `HttpOnly`, so page scripts can never
 * read it; the browser never sees the backend either, only `/api/*` routes.
 */

export const SESSION_COOKIE = "audit_session";

export function sessionCookieOptions(expires: Date) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  };
}
