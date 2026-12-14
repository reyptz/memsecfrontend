import { describeFailure, fetchReports } from "@/server/auditApi";
import { failure, json, withUser } from "@/server/http";
import { getRepository } from "@/server/repositories";

type Context = { params: Promise<{ id: string }> };
const ID_RE = /^[0-9a-f]{32}$/;
const MAX_LIMIT = 100;

/**
 * Backend report history of one connected repository (`GET /api/reports`,
 * paginated, newest first). Unlike scan history this reflects the backend's own
 * report store, including audits triggered directly on the backend.
 */
export async function GET(request: Request, { params }: Context): Promise<Response> {
  const { id } = await params;
  if (!ID_RE.test(id)) return failure("not_found", 404);

  const search = new URL(request.url).searchParams;
  const rawLimit = search.get("limit");
  const limit = rawLimit === null ? 20 : Number(rawLimit);
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) return failure("invalid_limit", 400);

  return withUser(async (user) => {
    const repository = await getRepository(user.id, id);
    if (!repository) return failure("not_found", 404, "Dépôt introuvable.");
    const result = await fetchReports({
      repoUrl: repository.url,
      limit,
      cursor: search.get("cursor"),
    });
    if (!result.ok) {
      const status = result.failure.kind === "not_configured" ? 503 : 502;
      return failure("backend_error", status, describeFailure(result.failure));
    }
    return json(result.data);
  });
}
