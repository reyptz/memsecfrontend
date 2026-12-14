import "server-only";

import { createHmac } from "node:crypto";
import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";

/**
 * Client for the existing audit backend (FastAPI). It uses only the routes the
 * backend already exposes — this module never changes that API.
 *
 * Read routes (`/api/...`) require `Authorization: Bearer <DASHBOARD_API_TOKEN>`
 * and/or `X-Signature-256` + `X-Timestamp` over `METHOD\nPATH\nTIMESTAMP`
 * (HMAC-SHA256 of `WEBHOOK_HMAC_SECRET`). The signed path has no query string.
 *
 * - `GET  /api/reports/latest` and `GET /api/reports/{id}`
 * - `POST /api/audits` → 202 `{audit_id, status}` then `GET /api/audits/{id}`
 * - `GET  /health` and `GET /health/engines`
 * - `PATCH /api/findings/{id}` triage
 * - `POST /webhook/github` remains the synchronous fallback when `/api/audits`
 *   is absent. `zap_target_url` is never sent: the DAST target stays on the
 *   backend (`ZAP_CONTROLLED_TARGET_URL`).
 */

const AUDIT_API_URL = process.env.AUDIT_API_URL ?? "http://127.0.0.1:8000";

/** Generous: the backend allows 5 min for SAST and 30 min for DAST, plus clone, ML and LLM. */
const WEBHOOK_TIMEOUT_MS = 45 * 60 * 1000;
const READ_TIMEOUT_MS = 8_000;

export type AuditApiFailure =
  | { kind: "unreachable" }
  | { kind: "timeout" }
  | { kind: "no_report" }
  | { kind: "not_configured"; detail: string }
  | { kind: "rejected"; status: number; detail: string }
  | { kind: "backend_error"; status: number; detail: string };

export type AuditApiResult<T> = { ok: true; data: T } | { ok: false; failure: AuditApiFailure };

/**
 * Backend error texts can embed connection strings (the Mongo URI is part of
 * `MongoConnectionError`) or credentials in URLs: strip both before keeping them.
 */
export function redactSecrets(text: string): string {
  return text
    .replace(/mongodb(\+srv)?:\/\/[^\s'")]+/gi, "mongodb://[redacted]")
    .replace(/\/\/[^/@\s]+@/g, "//")
    .slice(0, 1_000);
}

async function readDetail(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json();
    if (typeof body === "object" && body !== null && "detail" in body) {
      const detail = (body as { detail: unknown }).detail;
      if (typeof detail === "string") return redactSecrets(detail);
      return redactSecrets(JSON.stringify(detail));
    }
  } catch {
    // not JSON
  }
  return "";
}

/** Bearer token and/or HMAC, exactly as `require_dashboard_read_auth` expects. */
function dashboardReadHeaders(method: string, path: string, tenantId?: string): Record<string, string> {
  const headers: Record<string, string> = { Accept: "application/json" };
  const token = process.env.DASHBOARD_API_TOKEN?.trim();
  const secret = process.env.WEBHOOK_HMAC_SECRET?.trim();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (secret) {
    const timestamp = String(Math.floor(Date.now() / 1000));
    const message = `${method.toUpperCase()}\n${path}\n${timestamp}`;
    headers["X-Timestamp"] = timestamp;
    headers["X-Signature-256"] = `sha256=${createHmac("sha256", secret).update(message, "utf8").digest("hex")}`;
  }
  if (tenantId) headers["X-Tenant-Id"] = tenantId;
  return headers;
}

export function auditCredentialsConfigured(): boolean {
  return Boolean(process.env.DASHBOARD_API_TOKEN?.trim() || process.env.WEBHOOK_HMAC_SECRET?.trim());
}

async function api(
  method: string,
  path: string,
  options: {
    query?: Record<string, string | number | null | undefined>;
    body?: string;
    timeoutMs?: number;
    tenantId?: string;
  } = {},
): Promise<Response | AuditApiFailure> {
  const url = new URL(path, AUDIT_API_URL);
  for (const [key, value] of Object.entries(options.query ?? {})) {
    if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, String(value));
  }
  const headers = dashboardReadHeaders(method, url.pathname, options.tenantId);
  if (options.body) headers["Content-Type"] = "application/json";
  try {
    return await fetch(url, {
      method,
      headers,
      body: options.body,
      cache: "no-store",
      signal: AbortSignal.timeout(options.timeoutMs ?? READ_TIMEOUT_MS),
    });
  } catch (error) {
    return error instanceof DOMException && error.name === "TimeoutError"
      ? { kind: "timeout" }
      : { kind: "unreachable" };
  }
}

async function interpret(response: Response | AuditApiFailure): Promise<AuditApiResult<Record<string, unknown>>> {
  if (!(response instanceof Response)) return { ok: false, failure: response };
  if (response.status === 404) return { ok: false, failure: { kind: "no_report" } };
  if (response.status === 401 || response.status === 503) {
    const detail = await readDetail(response);
    return {
      ok: false,
      failure: {
        kind: "not_configured",
        detail:
          detail ||
          (response.status === 401
            ? "Authentification refusée. DASHBOARD_API_TOKEN ou WEBHOOK_HMAC_SECRET doit être identique des deux côtés."
            : "Le backend d'audit n'est pas configuré pour cette opération."),
      },
    };
  }
  if (!response.ok) {
    return {
      ok: false,
      failure: {
        kind: response.status >= 400 && response.status < 500 ? "rejected" : "backend_error",
        status: response.status,
        detail: await readDetail(response),
      },
    };
  }
  try {
    const data: unknown = await response.json();
    if (typeof data === "object" && data !== null && !Array.isArray(data)) {
      return { ok: true, data: data as Record<string, unknown> };
    }
  } catch {
    // fall through
  }
  return { ok: false, failure: { kind: "backend_error", status: 502, detail: "Réponse reçue dans un format invalide." } };
}

/**
 * POST for the synchronous audit webhook. Not `fetch`: Node's fetch (undici)
 * aborts any request whose response headers take more than 5 minutes
 * (`headersTimeout`), and an audit routinely takes longer (Semgrep alone may
 * use its 5-minute budget). `node:http` lets the wait match the backend's own
 * limits.
 */
function postLongRunning(
  path: string,
  body: string,
  headers: Record<string, string>,
): Promise<Response | AuditApiFailure> {
  const url = new URL(path, AUDIT_API_URL);
  const send = url.protocol === "https:" ? httpsRequest : httpRequest;
  return new Promise((resolve) => {
    let settled = false;
    const done = (value: Response | AuditApiFailure) => {
      if (!settled) {
        settled = true;
        resolve(value);
      }
    };
    const req = send(
      url,
      {
        method: "POST",
        headers: { Accept: "application/json", "Content-Length": Buffer.byteLength(body), ...headers },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => chunks.push(chunk));
        res.on("end", () =>
          done(new Response(Buffer.concat(chunks), { status: res.statusCode ?? 502 })),
        );
        res.on("error", () => done({ kind: "unreachable" }));
      },
    );
    // Idle-socket timeout: the backend sends nothing until the audit is finished.
    req.setTimeout(WEBHOOK_TIMEOUT_MS, () => {
      req.destroy();
      done({ kind: "timeout" });
    });
    req.on("error", () => done({ kind: "unreachable" }));
    req.end(body);
  });
}

export async function fetchLatestReport(repoUrl?: string): Promise<AuditApiResult<Record<string, unknown>>> {
  return interpret(await api("GET", "/api/reports/latest", { query: { repo_url: repoUrl } }));
}

export async function fetchReportById(reportId: string): Promise<AuditApiResult<Record<string, unknown>>> {
  return interpret(await api("GET", `/api/reports/${encodeURIComponent(reportId)}`));
}

/** Lightweight row of `GET /api/reports` (the paginated report list). */
export interface ReportListItem {
  reportId: string;
  repoUrl: string | null;
  commitSha: string | null;
  score: number | null;
  riskLevel: string | null;
  totalFindings: number | null;
  createdAt: string | null;
}

export interface ReportPage {
  items: ReportListItem[];
  nextCursor: string | null;
}

function toReportListItem(raw: unknown): ReportListItem | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.report_id !== "string") return null;
  return {
    reportId: r.report_id,
    repoUrl: typeof r.repo_url === "string" ? r.repo_url : null,
    commitSha: typeof r.commit_sha === "string" ? r.commit_sha : null,
    score: typeof r.global_score === "number" ? r.global_score : null,
    riskLevel: typeof r.risk_level === "string" ? r.risk_level : null,
    totalFindings: typeof r.total_findings === "number" ? r.total_findings : null,
    createdAt: typeof r.created_at === "string" ? r.created_at : null,
  };
}

export async function fetchReports(input: {
  repoUrl?: string;
  limit?: number;
  cursor?: string | null;
  tenantId?: string;
}): Promise<AuditApiResult<ReportPage>> {
  const result = await interpret(
    await api("GET", "/api/reports", {
      query: { repo_url: input.repoUrl, limit: input.limit, cursor: input.cursor },
      tenantId: input.tenantId,
    }),
  );
  if (!result.ok) return result;
  const items = Array.isArray(result.data.items) ? result.data.items : [];
  return {
    ok: true,
    data: {
      items: items.map(toReportListItem).filter((item): item is ReportListItem => item !== null),
      nextCursor: typeof result.data.next_cursor === "string" ? result.data.next_cursor : null,
    },
  };
}

export interface AuditJobView {
  auditId: string;
  status: string;
  error: string | null;
  reportId: string | null;
  steps: Record<string, unknown>;
}

export async function enqueueAudit(input: {
  repoUrl: string;
  commitSha: string;
  parentSha: string | null;
  tenantId: string;
}): Promise<AuditApiResult<AuditJobView>> {
  const body = JSON.stringify({
    repo_url: input.repoUrl,
    commit_sha: input.commitSha,
    parent_sha: input.parentSha,
  });
  const result = await interpret(
    await api("POST", "/api/audits", { body, tenantId: input.tenantId, timeoutMs: 20_000 }),
  );
  if (!result.ok) return result;
  const view = toAuditJob(result.data);
  return view ? { ok: true, data: view } : { ok: false, failure: { kind: "backend_error", status: 502, detail: "Réponse d'audit invalide." } };
}

export async function getAuditJob(auditId: string, tenantId: string): Promise<AuditApiResult<AuditJobView>> {
  const result = await interpret(await api("GET", `/api/audits/${encodeURIComponent(auditId)}`, { tenantId }));
  if (!result.ok) return result;
  const view = toAuditJob(result.data);
  return view ? { ok: true, data: view } : { ok: false, failure: { kind: "backend_error", status: 502, detail: "Réponse d'audit invalide." } };
}

function toAuditJob(data: Record<string, unknown>): AuditJobView | null {
  if (typeof data.audit_id !== "string" || typeof data.status !== "string") return null;
  const steps = typeof data.steps === "object" && data.steps !== null && !Array.isArray(data.steps)
    ? (data.steps as Record<string, unknown>)
    : {};
  return {
    auditId: data.audit_id,
    status: data.status,
    error: typeof data.error === "string" ? data.error : null,
    reportId: typeof data.report_id === "string" ? data.report_id : null,
    steps,
  };
}

export type TriageState = "open" | "accepted_risk" | "false_positive" | "fixed";

export const TRIAGE_STATES: readonly TriageState[] = [
  "open",
  "accepted_risk",
  "false_positive",
  "fixed",
];

/** Current persisted triage of a finding, or `null` when none was recorded yet. */
export async function fetchFindingTriage(
  findingId: string,
  tenantId: string,
): Promise<AuditApiResult<Record<string, unknown>> | "none"> {
  const result = await interpret(
    await api("GET", `/api/findings/${encodeURIComponent(findingId)}/triage`, { tenantId }),
  );
  if (!result.ok && result.failure.kind === "no_report") return "none";
  return result;
}

export async function patchFindingTriage(input: {
  findingId: string;
  state: TriageState;
  comment?: string | null;
  by: string;
  tenantId: string;
}): Promise<AuditApiResult<Record<string, unknown>>> {
  const body = JSON.stringify({
    state: input.state,
    comment: input.comment ?? null,
    by: input.by,
  });
  return interpret(
    await api("PATCH", `/api/findings/${encodeURIComponent(input.findingId)}`, {
      body,
      tenantId: input.tenantId,
    }),
  );
}

export interface EngineIssue {
  id: string;
  status: string;
}

/** `GET /health/engines` — public on the backend, no secrets in the payload. */
export async function fetchEngineHealth(): Promise<
  { status: "ok" | "degraded" | "unknown"; issues: EngineIssue[] } | null
> {
  const response = await api("GET", "/health/engines", { timeoutMs: 8_000 });
  if (!(response instanceof Response) || !response.ok) return null;
  try {
    const body: unknown = await response.json();
    if (typeof body !== "object" || body === null) return null;
    const record = body as { status?: unknown; components?: unknown };
    const components = typeof record.components === "object" && record.components !== null ? record.components : {};
    const issues: EngineIssue[] = [];
    for (const [id, raw] of Object.entries(components)) {
      const status = typeof raw === "object" && raw !== null ? (raw as { status?: unknown }).status : undefined;
      // Mirrors the backend's own rule: only `failed` / `missing` degrade the platform.
      if (status !== "failed" && status !== "missing") continue;
      issues.push({ id, status });
    }
    const status = record.status === "ok" || record.status === "degraded" ? record.status : issues.length ? "degraded" : "unknown";
    return { status, issues };
  } catch {
    return null;
  }
}

export function webhookSecretConfigured(): boolean {
  return Boolean(process.env.WEBHOOK_HMAC_SECRET?.trim());
}

export async function triggerAudit(input: {
  repoUrl: string;
  commitSha: string;
  parentSha: string | null;
}): Promise<AuditApiResult<Record<string, unknown>>> {
  const secret = process.env.WEBHOOK_HMAC_SECRET?.trim();
  if (!secret) {
    return {
      ok: false,
      failure: {
        kind: "not_configured",
        detail: "WEBHOOK_HMAC_SECRET n'est pas défini sur le serveur du tableau de bord.",
      },
    };
  }

  // The signature covers these exact bytes: send the same string that was signed.
  const body = JSON.stringify({
    repo_url: input.repoUrl,
    commit_sha: input.commitSha,
    parent_sha: input.parentSha,
    zap_target_url: null,
  });
  const signature = `sha256=${createHmac("sha256", secret).update(body, "utf8").digest("hex")}`;

  const response = await postLongRunning("/webhook/github", body, {
    "Content-Type": "application/json",
    "X-Hub-Signature-256": signature,
  });
  if (!(response instanceof Response)) return { ok: false, failure: response };

  if (response.ok) {
    try {
      const data: unknown = await response.json();
      if (typeof data === "object" && data !== null && !Array.isArray(data)) {
        return { ok: true, data: data as Record<string, unknown> };
      }
    } catch {
      // fall through
    }
    return { ok: false, failure: { kind: "backend_error", status: 502, detail: "Rapport reçu dans un format invalide." } };
  }

  const detail = await readDetail(response);
  if (response.status === 401) {
    return {
      ok: false,
      failure: {
        kind: "not_configured",
        detail: `Le backend a refusé la signature du webhook (${detail || "401"}). WEBHOOK_HMAC_SECRET doit être identique sur le tableau de bord et le backend.`,
      },
    };
  }
  if (response.status === 503) return { ok: false, failure: { kind: "not_configured", detail } };
  if (response.status >= 400 && response.status < 500) {
    return { ok: false, failure: { kind: "rejected", status: response.status, detail } };
  }
  return { ok: false, failure: { kind: "backend_error", status: response.status, detail } };
}

export function describeFailure(failure: AuditApiFailure): string {
  switch (failure.kind) {
    case "unreachable":
      return "Le backend d'audit est injoignable.";
    case "timeout":
      return "Le backend d'audit n'a pas répondu à temps.";
    case "no_report":
      return "Le backend d'audit n'a aucun rapport.";
    case "not_configured":
      return failure.detail || "Le backend d'audit n'est pas configuré pour lancer des audits.";
    case "rejected":
      return failure.detail || `Le backend d'audit a refusé la requête (${failure.status}).`;
    case "backend_error":
      return failure.detail || `Le backend d'audit a échoué (${failure.status}).`;
  }
}
