import { describeFailure, fetchFindingTriage } from "@/server/auditApi";
import { failure, json, withUser } from "@/server/http";

type Context = { params: Promise<{ id: string }> };

/** Backend finding ids are opaque strings (uuid, hash or `cwe|file|line`). */
const FINDING_ID_RE = /^[A-Za-z0-9._:|%-]{1,200}$/;

/**
 * Persisted triage state of a finding. Answers `open` when the backend has no
 * record yet, so the UI always has a state to render.
 */
export async function GET(_request: Request, { params }: Context): Promise<Response> {
  const { id } = await params;
  if (!FINDING_ID_RE.test(id)) return failure("not_found", 404);
  return withUser(async (user) => {
    const result = await fetchFindingTriage(id, user.id);
    if (result === "none") return json({ state: "open", comment: null, by: null, updatedAt: null });
    if (!result.ok) {
      const status = result.failure.kind === "not_configured" ? 503 : 502;
      return failure("backend_error", status, describeFailure(result.failure));
    }
    return json({
      state: typeof result.data.state === "string" ? result.data.state : "open",
      comment: typeof result.data.comment === "string" ? result.data.comment : null,
      by: typeof result.data.by === "string" ? result.data.by : null,
      updatedAt: typeof result.data.updated_at === "string" ? result.data.updated_at : null,
    });
  });
}
