import "server-only";

import { randomUUID } from "node:crypto";
import { describeFailure, fetchLatestReport, redactSecrets, triggerAudit } from "./auditApi";
import { headCommit } from "./git";
import { COLLECTIONS, getDb } from "./mongo";

/**
 * Connected repositories and scan history, owned by the dashboard (one set per
 * account). A scan calls the backend's webhook and keeps the report it returns,
 * so each account only ever sees reports of its own repositories.
 */

export type ScanStatus = "queued" | "running" | "succeeded" | "failed";

export interface RepositoryDoc {
  id: string;
  ownerId: string;
  name: string;
  url: string;
  branch: string;
  createdAt: string;
}

export interface ScanDoc {
  id: string;
  ownerId: string;
  repositoryId: string;
  repoUrl: string;
  branch: string;
  status: ScanStatus;
  commitSha: string | null;
  parentSha: string | null;
  error: string | null;
  score: number | null;
  riskLevel: string | null;
  totalFindings: number | null;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  /** Full report returned by the backend webhook (schema 2.0). */
  report: Record<string, unknown> | null;
}

/** A scan still "running" after this long was lost (server restart, crash). */
const STALE_SCAN_MS = 50 * 60 * 1000;

const now = () => new Date().toISOString();
const newId = () => randomUUID().replace(/-/g, "");

async function repositories() {
  return (await getDb()).collection<RepositoryDoc>(COLLECTIONS.repositories);
}
async function scans() {
  return (await getDb()).collection<ScanDoc>(COLLECTIONS.scans);
}

const NO_ID = { projection: { _id: 0 } } as const;

/* ------------------------------ repositories ----------------------------- */

export async function listRepositories(ownerId: string): Promise<RepositoryDoc[]> {
  return (await repositories()).find({ ownerId }, NO_ID).sort({ createdAt: -1 }).toArray();
}

export async function getRepository(ownerId: string, id: string): Promise<RepositoryDoc | null> {
  return (await repositories()).findOne({ ownerId, id }, NO_ID);
}

export async function createRepository(input: Omit<RepositoryDoc, "id" | "createdAt">): Promise<RepositoryDoc | "duplicate"> {
  const doc: RepositoryDoc = { ...input, id: newId(), createdAt: now() };
  try {
    await (await repositories()).insertOne({ ...doc });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) return "duplicate";
    throw error;
  }
  return doc;
}

/** Removes the repository and its scan history from the dashboard (backend reports are untouched). */
export async function deleteRepository(ownerId: string, id: string): Promise<boolean> {
  const { deletedCount } = await (await repositories()).deleteOne({ ownerId, id });
  if (deletedCount) await (await scans()).deleteMany({ ownerId, repositoryId: id });
  return deletedCount > 0;
}

/* ---------------------------------- scans -------------------------------- */

async function failStaleScans(filter: Partial<ScanDoc>): Promise<void> {
  const cutoff = new Date(Date.now() - STALE_SCAN_MS).toISOString();
  await (await scans()).updateMany(
    { ...filter, status: { $in: ["queued", "running"] }, createdAt: { $lt: cutoff } },
    { $set: { status: "failed", error: "Le scan a été interrompu (aucune réponse du backend d'audit).", finishedAt: now() } },
  );
}

const SCAN_SUMMARY = { projection: { _id: 0, report: 0 } } as const;

export async function latestScan(ownerId: string, repositoryId: string): Promise<Omit<ScanDoc, "report"> | null> {
  await failStaleScans({ ownerId, repositoryId });
  const scan = await (await scans()).findOne({ ownerId, repositoryId }, { ...SCAN_SUMMARY, sort: { createdAt: -1 } });
  await reconcileLostReply(scan);
  return scan ? (await scans()).findOne({ id: scan.id }, SCAN_SUMMARY) : null;
}

export async function listScans(ownerId: string, repositoryId: string, limit = 20) {
  await failStaleScans({ ownerId, repositoryId });
  return (await scans()).find({ ownerId, repositoryId }, SCAN_SUMMARY).sort({ createdAt: -1 }).limit(limit).toArray();
}

export async function lastSucceededScan(ownerId: string, repositoryId: string): Promise<Omit<ScanDoc, "report"> | null> {
  return (await scans()).findOne(
    { ownerId, repositoryId, status: "succeeded" },
    { ...SCAN_SUMMARY, sort: { finishedAt: -1 } },
  );
}

export async function hasActiveScan(ownerId: string, repositoryId: string): Promise<boolean> {
  await failStaleScans({ ownerId, repositoryId });
  return (await (await scans()).countDocuments({ ownerId, repositoryId, status: { $in: ["queued", "running"] } })) > 0;
}

export async function createScan(repository: RepositoryDoc): Promise<ScanDoc> {
  const doc: ScanDoc = {
    id: newId(),
    ownerId: repository.ownerId,
    repositoryId: repository.id,
    repoUrl: repository.url,
    branch: repository.branch,
    status: "queued",
    commitSha: null,
    parentSha: null,
    error: null,
    score: null,
    riskLevel: null,
    totalFindings: null,
    createdAt: now(),
    startedAt: null,
    finishedAt: null,
    report: null,
  };
  await (await scans()).insertOne({ ...doc });
  return doc;
}

async function updateScan(id: string, fields: Partial<ScanDoc>): Promise<void> {
  await (await scans()).updateOne({ id }, { $set: fields });
}

async function markSucceeded(scanId: string, report: Record<string, unknown>): Promise<void> {
  await updateScan(scanId, {
    status: "succeeded",
    error: null,
    score: typeof report.global_score === "number" ? report.global_score : null,
    riskLevel: typeof report.risk_level === "string" ? report.risk_level : null,
    totalFindings: typeof report.total_findings === "number" ? report.total_findings : null,
    // Keep the report as received, with `created_at` for ordering (the webhook reply has none).
    report: { ...report, created_at: typeof report.created_at === "string" ? report.created_at : now() },
    finishedAt: now(),
  });
}

/** The backend's latest report, if it is the audit of exactly this repository and commit. */
async function storedBackendReport(repoUrl: string, commitSha: string): Promise<Record<string, unknown> | null> {
  const latest = await fetchLatestReport();
  if (!latest.ok) return null;
  const sameRepo = typeof latest.data.repo_url === "string" && sameRepository(latest.data.repo_url, repoUrl);
  return sameRepo && latest.data.commit_sha === commitSha ? latest.data : null;
}

const LOST_REPLY_ERRORS = new Set([
  describeFailure({ kind: "unreachable" }),
  describeFailure({ kind: "timeout" }),
]);

/**
 * A scan marked failed because the webhook reply was lost may have completed on
 * the backend anyway: reconcile it with the stored report when possible.
 */
async function reconcileLostReply(scan: Omit<ScanDoc, "report"> | null): Promise<void> {
  if (!scan || scan.status !== "failed" || !scan.commitSha || !LOST_REPLY_ERRORS.has(scan.error ?? "")) return;
  const stored = await storedBackendReport(scan.repoUrl, scan.commitSha);
  if (stored) await markSucceeded(scan.id, stored);
}

/**
 * Runs one scan to completion. Called after the HTTP response is sent
 * (`after()`), because the backend webhook is synchronous and can take minutes.
 */
export async function runScan(scan: ScanDoc): Promise<void> {
  await updateScan(scan.id, { status: "running", startedAt: now() });
  try {
    const commitSha = await headCommit(scan.repoUrl, scan.branch);
    // The backend loads the previous state by `parent_sha` to compute the evolution.
    const previous = await lastSucceededScan(scan.ownerId, scan.repositoryId);
    const parentSha = previous?.commitSha && previous.commitSha !== commitSha ? previous.commitSha : null;
    await updateScan(scan.id, { commitSha, parentSha });

    const result = await triggerAudit({ repoUrl: scan.repoUrl, commitSha, parentSha });
    if (!result.ok) {
      // The connection may drop while the backend still finishes and stores
      // the report: look for it before declaring the scan failed.
      if (result.failure.kind === "unreachable" || result.failure.kind === "timeout") {
        const stored = await storedBackendReport(scan.repoUrl, commitSha);
        if (stored) return markSucceeded(scan.id, stored);
      }
      await updateScan(scan.id, { status: "failed", error: describeFailure(result.failure), finishedAt: now() });
      return;
    }
    await markSucceeded(scan.id, result.data);
  } catch (error) {
    await updateScan(scan.id, {
      status: "failed",
      error: redactSecrets(error instanceof Error ? error.message : "Erreur inattendue."),
      finishedAt: now(),
    }).catch(() => undefined);
  }
}

/* ------------------------------ public shapes ----------------------------- */

function withoutOwner<T extends { ownerId?: string }>(doc: T | null): Omit<T, "ownerId"> | null {
  if (!doc) return null;
  const { ownerId: _ownerId, ...rest } = doc;
  void _ownerId;
  return rest;
}

/** Repository as sent to its owner's browser, with its latest and last successful scans. */
export async function repositorySummary(repo: RepositoryDoc) {
  // Sequential: `latestScan` may reconcile a lost webhook reply into a success.
  const scan = await latestScan(repo.ownerId, repo.id);
  const succeeded = await lastSucceededScan(repo.ownerId, repo.id);
  return { ...withoutOwner(repo), latestScan: withoutOwner(scan), lastSucceededScan: withoutOwner(succeeded) };
}

/** Report kept for one of the account's scans (`null` if not found or not succeeded). */
export async function getScanReport(
  ownerId: string,
  repositoryId: string,
  scanId: string,
): Promise<Record<string, unknown> | null> {
  const scan = await (await scans()).findOne(
    { ownerId, repositoryId, id: scanId, status: "succeeded" },
    { projection: { _id: 0, report: 1 } },
  );
  return scan?.report ?? null;
}

/* --------------------------------- reports -------------------------------- */

function sameRepository(a: string, b: string): boolean {
  const canonical = (url: string) =>
    url.trim().toLowerCase().replace(/\/\/[^/@\s]*@/, "//").replace(/\.git$/, "").replace(/\/+$/, "");
  return canonical(a) === canonical(b);
}

function reportTime(report: Record<string, unknown>): number {
  const value = typeof report.created_at === "string" ? Date.parse(report.created_at) : Number.NaN;
  return Number.isNaN(value) ? 0 : value;
}

export type LatestReport =
  | { ok: true; report: Record<string, unknown> }
  | { ok: false; reason: "none" }
  | { ok: false; reason: "backend"; detail: string };

/**
 * Latest report visible to this account: the newest of
 * - its own scans (reports returned by the webhook), and
 * - the backend's global `GET /api/reports/latest`, only when it audited one
 *   of the account's repositories (e.g. an audit triggered by GitHub directly).
 * Reports of other repositories are never shown.
 */
export async function latestReportFor(ownerId: string, repositoryId?: string): Promise<LatestReport> {
  const repos = repositoryId
    ? [await getRepository(ownerId, repositoryId)].filter((r): r is RepositoryDoc => r !== null)
    : await listRepositories(ownerId);
  // No repository (or not this account's): nothing can be shown, don't ask the backend.
  if (repos.length === 0) return { ok: false, reason: "none" };

  const filter: Partial<ScanDoc> = repositoryId ? { ownerId, repositoryId } : { ownerId };
  const own = await (await scans()).findOne(
    { ...filter, status: "succeeded" },
    { projection: { _id: 0, report: 1 }, sort: { finishedAt: -1 } },
  );
  let best = own?.report ?? null;

  const backend = await fetchLatestReport();
  if (backend.ok) {
    const backendRepo = typeof backend.data.repo_url === "string" ? backend.data.repo_url : "";
    const belongsToUser = repos.some((repo) => sameRepository(repo.url, backendRepo));
    if (belongsToUser && (!best || reportTime(backend.data) > reportTime(best))) best = backend.data;
  } else if (!best && backend.failure.kind !== "no_report") {
    return { ok: false, reason: "backend", detail: describeFailure(backend.failure) };
  }

  return best ? { ok: true, report: best } : { ok: false, reason: "none" };
}
