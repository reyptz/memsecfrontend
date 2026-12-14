import { describeFailure, patchFindingTriage, TRIAGE_STATES, type TriageState } from "@/server/auditApi";
import { failure, json, readJsonObject, withUser } from "@/server/http";

type Context = { params: Promise<{ id: string }> };

/** Backend finding ids are opaque strings (uuid, hash or `cwe|file|line`). */
const FINDING_ID_RE = /^[A-Za-z0-9._:|%-]{1,200}$/;

/**
 * Records a triage decision (open / accepted_risk / false_positive / fixed) on a
 * finding. The reviewer identity is taken from the session, never the client.
 */
export async function PATCH(request: Request, { params }: Context): Promise<Response> {
  const { id } = await params;
  if (!FINDING_ID_RE.test(id)) return failure("not_found", 404);

  const body = await readJsonObject(request);
  const state = body?.state;
  if (!body || typeof state !== "string" || !(TRIAGE_STATES as readonly string[]).includes(state)) {
    return failure("invalid_body", 400, "État de triage invalide.");
  }
  const comment = typeof body.comment === "string" && body.comment.trim() !== "" ? body.comment.slice(0, 2000) : null;

  return withUser(async (user) => {
    const by = user.email || user.id;
    const result = await patchFindingTriage({
      findingId: id,
      state: state as TriageState,
      comment,
      by,
      tenantId: user.id,
    });
    if (!result.ok) {
      const status = result.failure.kind === "not_configured" ? 503 : 502;
      return failure("backend_error", status, describeFailure(result.failure));
    }
    return json({
      state: typeof result.data.state === "string" ? result.data.state : state,
      comment: typeof result.data.comment === "string" ? result.data.comment : comment,
      by: typeof result.data.by === "string" ? result.data.by : by,
      updatedAt: typeof result.data.updated_at === "string" ? result.data.updated_at : new Date().toISOString(),
    });
  });
}
