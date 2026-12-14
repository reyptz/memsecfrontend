"use client";

import { cn } from "@/utils";
import { useTranslations } from "next-intl";
import React, { useEffect, useState } from "react";

/** Same vocabulary as the backend `TriageState`. */
const STATES = ["open", "accepted_risk", "false_positive", "fixed"] as const;
type TriageState = (typeof STATES)[number];

const SELECTED_TONE: Record<TriageState, string> = {
  open: "bg-gray-700 text-white ring-gray-700 dark:bg-gray-200 dark:text-gray-900 dark:ring-gray-200",
  accepted_risk: "bg-warning-500 text-white ring-warning-500",
  false_positive: "bg-gray-700 text-white ring-gray-700 dark:bg-gray-200 dark:text-gray-900 dark:ring-gray-200",
  fixed: "bg-success-500 text-white ring-success-500",
};

/**
 * Records the review decision of a finding on the audit backend (persisted per
 * tenant). The current state is loaded from `GET /api/findings/{id}/triage` and
 * every change is sent to `PATCH /api/findings/{id}`.
 */
export default function TriageControls({ findingId }: { findingId: string }) {
  const t = useTranslations("security.triage");
  const [state, setState] = useState<TriageState | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setState(null);
    setError(null);
    fetch(`/api/findings/${encodeURIComponent(findingId)}/triage`, {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (response) => {
        if (response.status === 401) {
          window.location.assign("/signin");
          return;
        }
        const body: unknown = response.ok ? await response.json() : null;
        const value =
          typeof body === "object" && body !== null && "state" in body
            ? (body as { state: unknown }).state
            : null;
        setState(
          typeof value === "string" && (STATES as readonly string[]).includes(value)
            ? (value as TriageState)
            : "open",
        );
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [findingId]);

  const choose = async (next: TriageState) => {
    setSaving(true);
    setError(null);
    try {
      const response = await fetch(`/api/findings/${encodeURIComponent(findingId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state: next }),
      });
      if (response.status === 401) {
        window.location.assign("/signin");
        return;
      }
      if (!response.ok) throw new Error(String(response.status));
      setState(next);
    } catch {
      setError(t("failed"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <h4 className="mb-2 font-semibold text-gray-800 dark:text-white">{t("title")}</h4>
      <div className="flex flex-wrap gap-2" role="group" aria-label={t("title")}>
        {STATES.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={state === value}
            disabled={saving || state === null}
            onClick={() => void choose(value)}
            className={cn(
              "rounded-full px-3 py-1.5 text-xs font-medium ring-1 transition disabled:opacity-60",
              state === value
                ? SELECTED_TONE[value]
                : "bg-white text-gray-600 ring-gray-200 hover:ring-brand-300 dark:bg-gray-900 dark:text-gray-300 dark:ring-gray-700",
            )}
          >
            {t(`states.${value}`)}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-xs text-error-600 dark:text-error-400">
          {error}
        </p>
      )}
    </div>
  );
}
