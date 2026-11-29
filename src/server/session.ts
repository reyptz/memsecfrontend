import "server-only";

import { cookies } from "next/headers";
import { SESSION_COOKIE, sessionCookieOptions } from "@/utils/session";
import type { AuthResult } from "./auth";
import { failure, handleError, json, readJsonObject } from "./http";

/** Shared by sign-up and sign-in: runs `action`, then stores the session token in an HttpOnly cookie. */
export async function startSession(
  request: Request,
  action: (email: string, password: string) => Promise<AuthResult>,
): Promise<Response> {
  const body = await readJsonObject(request);
  const email = body?.email;
  const password = body?.password;
  if (typeof email !== "string" || typeof password !== "string" || password.length > 1024) {
    return failure("invalid_body", 400);
  }
  try {
    const result = await action(email, password);
    if (!result.ok) return failure("rejected", result.status, result.message);
    (await cookies()).set(SESSION_COOKIE, result.token, sessionCookieOptions(result.expiresAt));
    return json({ user: result.user });
  } catch (error) {
    return handleError(error);
  }
}
