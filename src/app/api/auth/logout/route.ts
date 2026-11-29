import { logout } from "@/server/auth";
import { handleError, noContent } from "@/server/http";
import { SESSION_COOKIE } from "@/utils/session";
import { cookies } from "next/headers";

/** Revokes the session in MongoDB, then clears the cookie whatever happens. */
export async function POST(): Promise<Response> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  store.delete(SESSION_COOKIE);
  if (!token) return noContent();
  try {
    await logout(token);
    return noContent();
  } catch (error) {
    return handleError(error);
  }
}
