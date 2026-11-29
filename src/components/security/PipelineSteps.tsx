"use client";

import Badge from "@/components/ui/badge/Badge";
import type { AuditReport, StepStatus } from "@/utils/audit/types";
import { useTranslations } from "next-intl";
import React from "react";

const STATUS_COLORS = {
  ok: "success",
  partial: "warning",
  skipped: "light",
  timeout: "warning",
  failed: "error",
} as const satisfies Record<StepStatus, "success" | "warning" | "light" | "error">;

const BAR_COLORS: Record<StepStatus, string> = {
  ok: "bg-success-500",
  partial: "bg-warning-500",
  skipped: "bg-gray-300 dark:bg-gray-600",
  timeout: "bg-orange-500",
  failed: "bg-error-500",
};

function formatDuration(ms: number): string {
  if (ms < 1_000) return `${Math.round(ms)} ms`;
  if (ms < 60_000) return `${(ms / 1_000).toFixed(1)} s`;
  return `${Math.floor(ms / 60_000)} min ${Math.round((ms % 60_000) / 1_000)} s`;
}

/**
 * Observability block of a schema 2.0 report: each pipeline step with its
 * outcome, duration and findings, the engine versions and the ML model used.
 * Renders nothing for legacy 1.0 reports, which have no such data.
 */
export default function PipelineSteps({ report }: { report: AuditReport }) {
  const t = useTranslations("security.pipeline");
  if (report.steps.length === 0) return null;

  const stepLabel = (name: string) => (t.has(`steps.${name}`) ? t(`steps.${name}`) : name);
  const longest = Math.max(1, ...report.steps.map((step) => step.durationMs));
  const total = report.steps.reduce((sum, step) => sum + step.durationMs, 0);
  const engines = Object.entries(report.engineVersions);

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">{t("title")}</h3>
        <span className="text-xs text-gray-400">
          {t("total", { duration: formatDuration(total) })} · {t("schema", { version: report.schemaVersion })}
        </span>
      </div>

      <ul className="mt-4 divide-y divide-gray-100 dark:divide-gray-800">
        {report.steps.map((step) => (
          <li key={step.name} className="grid grid-cols-1 items-center gap-x-4 gap-y-1 py-2.5 text-sm md:grid-cols-[minmax(0,14rem)_1fr_auto]">
            <div className="min-w-0">
              <span className="font-medium text-gray-800 dark:text-white/90">{stepLabel(step.name)}</span>
              {step.error && (
                <p className="mt-0.5 text-xs break-words text-error-600 dark:text-error-400">{step.error}</p>
              )}
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
              <div
                className={`h-full rounded-full ${BAR_COLORS[step.status]}`}
                style={{ width: `${Math.max(1.5, (step.durationMs / longest) * 100)}%` }}
              />
            </div>
            <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
              <span>{t("findings", { count: step.findingsCount })}</span>
              <span className="font-mono">{formatDuration(step.durationMs)}</span>
              <Badge size="sm" color={STATUS_COLORS[step.status]}>
                {t(`status.${step.status}`)}
              </Badge>
            </div>
          </li>
        ))}
      </ul>

      {(engines.length > 0 || report.mlModel) && (
        <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 pt-4 text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
          {engines.map(([engine, version]) => (
            <span key={engine} className="rounded bg-gray-100 px-2 py-0.5 font-mono dark:bg-gray-800">
              {engine} {version}
            </span>
          ))}
          {report.mlModel && (
            <span className="rounded bg-gray-100 px-2 py-0.5 dark:bg-gray-800">
              {t("model", {
                name: report.mlModel.name ?? "ML",
                version: report.mlModel.version ?? "?",
              })}
              {report.mlModel.f1 !== null && ` · F1 ${report.mlModel.f1.toFixed(3)}`}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
