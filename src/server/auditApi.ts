import "server-only";

import { createHmac } from "node:crypto";
import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";

/**
 * Client for the existing audit backend (FastAPI). It uses only the routes the
 * backend exposes, with their exact contracts:
 *
 * - `GET  /api/reports/latest` → latest report (schema 1.0 or 2.0), 404 if none,
 *   503 if MongoDB is down.
 * - `POST /webhook/github`     → runs an audit synchronously and returns the
 *   report. Body `{repo_url, commit_sha, parent_sha}` signed with
 *   `X-Hub-Signature-256: sha256=<HMAC-SHA256(body, WEBHOOK_HMAC_SECRET)>`.
 *   `zap_target_url` must stay null: the DAST target is configured on the
 *   backend (`ZAP_CONTROLLED_TARGET_URL` / `ZAP_TARGET_URL`).
 *   400 = rejected input (anti-SSRF), 401 = bad signature, 503 = HMAC/DAST/Mongo
 *   not configured or down, 500 = pipeline failure.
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

async function request(path: string, init: RequestInit, timeoutMs: number): Promise<Response | AuditApiFailure> {
  try {
    return await fetch(new URL(path, AUDIT_API_URL), {
      ...init,
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    return error instanceof DOMException && error.name === "TimeoutError"
      ? { kind: "timeout" }
      : { kind: "unreachable" };
  }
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

export async function fetchLatestReport(): Promise<AuditApiResult<Record<string, unknown>>> {
  const response = await request("/api/reports/latest", { headers: { Accept: "application/json" } }, READ_TIMEOUT_MS);
  if (!(response instanceof Response)) return { ok: false, failure: response };
  if (response.status === 404) return { ok: false, failure: { kind: "no_report" } };
  if (!response.ok) {
    return { ok: false, failure: { kind: "backend_error", status: response.status, detail: await readDetail(response) } };
  }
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
