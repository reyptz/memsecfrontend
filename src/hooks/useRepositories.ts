"use client";

import { toRiskLevel } from "@/utils/audit/normalize";
import { useCallback, useEffect, useRef, useState } from "react";

export type ScanStatus = "queued" | "running" | "succeeded" | "failed";

/** One pipeline step of a running audit, mirrored from `GET /api/audits/{id}`. */
export interface ScanStep {
  name: string;
  status: string;
}

export interface ScanJob {
  id: string;
  status: ScanStatus;
  branch: string;
  commitSha: string | null;
  parentSha: string | null;
  error: string | null;
  score: number | null;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  /** Live step statuses while the async audit runs (`null` for the webhook path). */
  progress: ScanStep[] | null;
}

export interface ReportSummary {
  commitSha: string;
  score: number;
  riskLevel: string;
  totalFindings: number;
  createdAt: string | null;
}

export interface Repository {
  id: string;
  name: string;
  url: string;
  branch: string;
  createdAt: string;
  latestJob: ScanJob | null;
  latestReport: ReportSummary | null;
}

export type RepositoriesState =
  | { status: "loading" }
  | { status: "ready"; repositories: Repository[] }
  | { status: "error" };

/** Thrown by mutations; `message` is the backend's user-facing explanation. */
export class RepositoryRequestError extends Error {}

const POLL_INTERVAL_MS = 4_000;

type Raw = Record<string, unknown>;
const str = (v: unknown): string | null => (typeof v === "string" ? v : null);
const num = (v: unknown): number | null => (typeof v === "number" ? v : null);

function toProgress(raw: unknown): ScanStep[] | null {
  if (!Array.isArray(raw)) return null;
  const steps: ScanStep[] = [];
  for (const item of raw) {
    if (typeof item !== "object" || item === null) continue;
    const record = item as Raw;
    if (typeof record.name === "string" && typeof record.status === "string") {
      steps.push({ name: record.name, status: record.status });
    }
  }
  return steps.length ? steps : null;
}

// Shapes produced by the dashboard routes (src/app/api/repositories).
function toJob(raw: unknown): ScanJob | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Raw;
  const status = str(r.status);
  if (!str(r.id) || !["queued", "running", "succeeded", "failed"].includes(status ?? "")) {
    return null;
  }
  return {
    id: r.id as string,
    status: status as ScanStatus,
    branch: str(r.branch) ?? "",
    commitSha: str(r.commitSha),
    parentSha: str(r.parentSha),
    error: str(r.error),
    score: num(r.score),
    createdAt: str(r.createdAt) ?? "",
    startedAt: str(r.startedAt),
    finishedAt: str(r.finishedAt),
    progress: toProgress(r.progress),
  };
}

function toReport(raw: unknown): ReportSummary | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Raw;
  if (r.status !== "succeeded") return null;
  return {
    commitSha: str(r.commitSha) ?? "",
    score: num(r.score) ?? 0,
    riskLevel: toRiskLevel(r.riskLevel),
    totalFindings: num(r.totalFindings) ?? 0,
    createdAt: str(r.finishedAt),
  };
}

function toRepository(raw: unknown): Repository | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Raw;
  if (!str(r.id) || !str(r.url)) return null;
  return {
    id: r.id as string,
    name: str(r.name) ?? (r.url as string),
    url: r.url as string,
    branch: str(r.branch) ?? "",
    createdAt: str(r.createdAt) ?? "",
    latestJob: toJob(r.latestScan),
    latestReport: toReport(r.lastSucceededScan),
  };
}

export function isActive(job: ScanJob | null): boolean {
  return job?.status === "queued" || job?.status === "running";
}

async function mutate(url: string, init: RequestInit): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch {
    throw new RepositoryRequestError("");
  }
  if (response.status === 401) {
    window.location.assign("/signin");
    throw new RepositoryRequestError("");
  }
  if (response.status === 204) return null;
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      typeof body === "object" && body !== null && "message" in body
        ? String((body as Raw).message)
        : "";
    throw new RepositoryRequestError(message);
  }
  return body;
}

export function useRepositories() {
  const [state, setState] = useState<RepositoriesState>({ status: "loading" });
  const controllerRef = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    try {
      const response = await fetch("/api/repositories", {
        signal: controller.signal,
        cache: "no-store",
      });
      if (response.status === 401) {
        window.location.assign("/signin");
        return;
      }
      if (!response.ok) throw new Error(String(response.status));
      const body: unknown = await response.json();
      const repositories = Array.isArray(body)
        ? body.map(toRepository).filter((r): r is Repository => r !== null)
        : [];
      setState({ status: "ready", repositories });
    } catch {
      if (!controller.signal.aborted) setState({ status: "error" });
    }
  }, []);

  useEffect(() => {
    void load();
    return () => controllerRef.current?.abort();
  }, [load]);

  // Poll while a scan is queued or running, so its status updates live.
  const scanning =
    state.status === "ready" && state.repositories.some((r) => isActive(r.latestJob));
  useEffect(() => {
    if (!scanning) return;
    const timer = window.setInterval(() => void load(), POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [scanning, load]);

  const connect = useCallback(
    async (input: { url: string; branch: string }) => {
      await mutate("/api/repositories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: input.url, branch: input.branch }),
      });
      await load();
    },
    [load],
  );

  const scan = useCallback(
    async (id: string) => {
      await mutate(`/api/repositories/${id}/scans`, { method: "POST" });
      await load();
    },
    [load],
  );

  const disconnect = useCallback(
    async (id: string) => {
      await mutate(`/api/repositories/${id}`, { method: "DELETE" });
      await load();
    },
    [load],
  );

  return { state, reload: load, connect, scan, disconnect };
}
