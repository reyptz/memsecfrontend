"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { normalizeReport } from "@/utils/audit/normalize";
import type { AuditReport } from "@/utils/audit/types";

export type AuditErrorCode = "unreachable" | "timeout" | "backend" | "invalid";

export type AuditState =
  | { status: "loading" }
  | { status: "empty" }
  | { status: "ready"; report: AuditReport }
  | { status: "error"; code: AuditErrorCode };

const ENDPOINT = "/api/audit/latest";

async function readErrorCode(response: Response): Promise<AuditErrorCode> {
  try {
    const body: unknown = await response.json();
    const error =
      typeof body === "object" && body !== null && "error" in body
        ? (body as { error: unknown }).error
        : null;
    if (error === "timeout") return "timeout";
    if (error === "unreachable") return "unreachable";
  } catch {
    // Body is not JSON: fall through to the generic code.
  }
  return "backend";
}

/** Rejects only when `signal` is aborted; every other failure is a state. */
async function requestReport(signal: AbortSignal): Promise<AuditState> {
  let response: Response;
  try {
    response = await fetch(ENDPOINT, { signal, cache: "no-store" });
  } catch (error) {
    if (signal.aborted) throw error;
    return { status: "error", code: "unreachable" };
  }

  if (response.status === 401) {
    window.location.assign("/signin");
    return { status: "loading" };
  }
  if (response.status === 404) return { status: "empty" };
  if (!response.ok) {
    return { status: "error", code: await readErrorCode(response) };
  }

  try {
    const raw: unknown = await response.json();
    return { status: "ready", report: normalizeReport(raw) };
  } catch (error) {
    if (signal.aborted) throw error;
    return { status: "error", code: "invalid" };
  }
}

/** Loads the latest audit report from the dashboard's own proxy route. */
export function useAuditReport() {
  const [state, setState] = useState<AuditState>({ status: "loading" });
  const [refreshing, setRefreshing] = useState(false);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    controllerRef.current = controller;
    requestReport(controller.signal)
      .then(setState)
      .catch(() => undefined); // aborted: the component is gone or superseded
    return () => controller.abort();
  }, []);

  const refresh = useCallback(() => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setRefreshing(true);
    requestReport(controller.signal)
      .then((next) => {
        setState(next);
        setRefreshing(false);
      })
      .catch(() => undefined);
  }, []);

  return { state, refreshing, refresh };
}
