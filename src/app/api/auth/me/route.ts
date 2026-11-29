import { json, withUser } from "@/server/http";

/** The signed-in user (id, email), or 401. */
export async function GET(): Promise<Response> {
  return withUser(async (user) => json(user));
}
