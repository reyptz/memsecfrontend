import { forBrowser } from "@/server/browserReport";
import { failure, json, withUser } from "@/server/http";
import { getScanReport } from "@/server/repositories";

type Context = { params: Promise<{ id: string; scanId: string }> };
const ID_RE = /^[0-9a-f]{32}$/;

/** Full report of one successful scan, for history and audit comparison. */
export async function GET(_request: Request, { params }: Context): Promise<Response> {
  const { id, scanId } = await params;
  if (!ID_RE.test(id) || !ID_RE.test(scanId)) return failure("not_found", 404);
  return withUser(async (user) => {
    const report = await getScanReport(user.id, id, scanId);
    return report ? json(forBrowser(report)) : failure("not_found", 404, "Rapport introuvable.");
  });
}
