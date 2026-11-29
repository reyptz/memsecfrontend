import { forBrowser } from "@/server/browserReport";
import { failure, json, withUser } from "@/server/http";
import { latestReportFor } from "@/server/repositories";

const ID_RE = /^[0-9a-f]{32}$/;

/** Latest audit report of the signed-in account (all its repositories, or `?repository=<id>`). */
export async function GET(request: Request): Promise<Response> {
  const repository = new URL(request.url).searchParams.get("repository");
  if (repository !== null && !ID_RE.test(repository)) return failure("invalid_repository", 400);

  return withUser(async (user) => {
    const result = await latestReportFor(user.id, repository ?? undefined);
    if (result.ok) return json(forBrowser(result.report));
    if (result.reason === "none") return failure("no_report", 404);
    return failure("backend_error", 502, result.detail);
  });
}
