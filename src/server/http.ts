import "server-only";

import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/utils/session";
import { currentUser, type User } from "./auth";
import { DatabaseUnavailableError } from "./mongo";

const NO_STORE = { "Cache-Control": "no-store" };

export function json(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: NO_STORE });
}

/** `{ error, message? }`: `error` is a stable code for the UI, `message` user-facing text. */
export function failure(error: string, status: number, message?: string): Response {
  return json(message ? { error, message } : { error }, status);
}

export function noContent(): Response {
  return new Response(null, { status: 204, headers: NO_STORE });
}

export async function readJsonObject(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await request.json();
    return typeof body === "object" && body !== null && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/**
 * Runs `handler` for the signed-in user. Answers 401 (and clears a dead cookie)
 * without a valid session, 503 when MongoDB is unreachable.
 */
export async function withUser(handler: (user: User) => Promise<Response>): Promise<Response> {
  try {
    const user = await currentUser();
    if (!user) {
      const store = await cookies();
      if (store.has(SESSION_COOKIE)) store.delete(SESSION_COOKIE);
      return failure("unauthenticated", 401);
    }
    return await handler(user);
  } catch (error) {
    return handleError(error);
  }
}

export function handleError(error: unknown): Response {
  if (error instanceof DatabaseUnavailableError) {
    return failure("database_unavailable", 503, "MongoDB est injoignable depuis le tableau de bord.");
  }
  console.error("[dashboard] unexpected error:", error instanceof Error ? error.message : error);
  return failure("internal_error", 500);
}
