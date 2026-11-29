import { register } from "@/server/auth";
import { startSession } from "@/server/session";

export async function POST(request: Request): Promise<Response> {
  return startSession(request, register);
}
