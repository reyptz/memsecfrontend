import { webhookSecretConfigured } from "@/server/auditApi";
import { failure, json, withUser } from "@/server/http";
import { createScan, getRepository, hasActiveScan, listScans, runScan } from "@/server/repositories";
import { after } from "next/server";

type Context = { params: Promise<{ id: string }> };
const ID_RE = /^[0-9a-f]{32}$/;

/** Scan history of one of the account's repositories (reports excluded). */
export async function GET(_request: Request, { params }: Context): Promise<Response> {
  const { id } = await params;
  if (!ID_RE.test(id)) return failure("not_found", 404);
  return withUser(async (user) => {
    if (!(await getRepository(user.id, id))) return failure("not_found", 404, "Dépôt introuvable.");
    const scans = await listScans(user.id, id);
    return json(scans.map(({ ownerId: _o, ...scan }) => (void _o, scan)));
  });
}

/**
 * Starts a scan of the tracked branch's latest commit. The backend webhook is
 * synchronous (minutes), so the scan runs after the response is sent and the
 * UI polls its status.
 */
export async function POST(_request: Request, { params }: Context): Promise<Response> {
  const { id } = await params;
  if (!ID_RE.test(id)) return failure("not_found", 404);
  return withUser(async (user) => {
    const repository = await getRepository(user.id, id);
    if (!repository) return failure("not_found", 404, "Dépôt introuvable.");
    if (!webhookSecretConfigured()) {
      return failure(
        "not_configured",
        503,
        "Scans désactivés : définissez WEBHOOK_HMAC_SECRET sur le tableau de bord (même valeur que sur le backend d'audit).",
      );
    }
    if (await hasActiveScan(user.id, id)) {
      return failure("rejected", 409, "Un scan est déjà en cours pour ce dépôt.");
    }
    const scan = await createScan(repository);
    after(() => runScan(scan));
    const { ownerId: _o, report: _r, ...publicScan } = scan;
    void _o;
    void _r;
    return json(publicScan, 202);
  });
}
