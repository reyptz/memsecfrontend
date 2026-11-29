"use client";

import { ArrowDownIcon, ArrowUpIcon } from "@/icons";
import { formatRelativeTime, shortSha } from "@/utils/audit/format";
import { buildCoverage, buildSourceSplit } from "@/utils/audit/insights";
import type { AuditReport, RiskLevel } from "@/utils/audit/types";
import { cn } from "@/utils";
import type { ApexOptions } from "apexcharts";
import { useLocale, useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import React, { useMemo } from "react";
import { SEVERITY_TONE } from "./Panel";

const ReactApexChart = dynamic(() => import("react-apexcharts"), { ssr: false });

// error-500, orange-500, warning-500, success-500, gray-400 (@theme palette).
const RISK_COLOR: Record<RiskLevel, string> = {
  critical: "#F04438",
  high: "#FB6514",
  moderate: "#F79009",
  low: "#12B76A",
  unknown: "#98A2B3",
};

const RISK_BADGE: Record<RiskLevel, string> = {
  critical: "bg-error-500",
  high: "bg-orange-500",
  moderate: "bg-warning-500",
  low: "bg-success-500",
  unknown: "bg-gray-400",
};

const RISK_GLOW: Record<RiskLevel, string> = {
  critical: "from-error-500/20",
  high: "from-orange-500/20",
  moderate: "from-warning-500/20",
  low: "from-success-500/20",
  unknown: "from-gray-400/10",
};

/**
 * Top of the command center: the score as a radial gauge, the risk level,
 * the evolution since the previous audit and the severity distribution bar.
 */
export default function RiskHero({ report }: { report: AuditReport }) {
  const t = useTranslations("security.command.hero");
  const tRisk = useTranslations("security.risk");
  const tSeverity = useTranslations("security.severity");
  const locale = useLocale();
  const color = RISK_COLOR[report.riskLevel];
  const split = buildSourceSplit(report);
  const coverage = buildCoverage(report);
  const tSteps = useTranslations("security.pipeline");
  const stepLabel = (name: string) => (tSteps.has(`steps.${name}`) ? tSteps(`steps.${name}`) : name);
  const scanned = formatRelativeTime(report.createdAt, locale);

  const options: ApexOptions = useMemo(
    () => ({
      chart: { type: "radialBar", sparkline: { enabled: true }, fontFamily: "Outfit, sans-serif" },
      colors: [color],
      plotOptions: {
        radialBar: {
          startAngle: -120,
          endAngle: 120,
          hollow: { size: "68%" },
          track: { background: "rgba(152,162,179,0.15)", strokeWidth: "100%" },
          dataLabels: {
            name: { show: false },
            value: {
              offsetY: 10,
              fontSize: "44px",
              fontWeight: 700,
              color,
              formatter: (value: number) => String(Math.round(value)),
            },
          },
        },
      },
      stroke: { lineCap: "round" },
    }),
    [color],
  );

  const total = report.totalFindings;
  const delta = report.evolution?.delta ?? null;

  return (
    <section
      className={cn(
        "relative overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900/60",
      )}
    >
      <div className={cn("pointer-events-none absolute inset-0 bg-gradient-to-br to-transparent", RISK_GLOW[report.riskLevel])} />
      <div className="relative grid grid-cols-1 items-center gap-6 p-6 lg:grid-cols-[260px_1fr]">
        <div className="relative mx-auto w-full max-w-64">
          <ReactApexChart options={options} series={[report.score]} type="radialBar" height={240} />
          <p className="-mt-6 text-center text-theme-xs tracking-widest text-gray-500 uppercase dark:text-gray-400">
            {t("score")}
          </p>
          {coverage.meaningless && (
            <p className="mt-2 text-center text-theme-xs font-semibold text-warning-600 dark:text-warning-400">
              {t("notMeaningful")}
            </p>
          )}
        </div>

        <div className="min-w-0 space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-3 py-1 text-theme-sm font-semibold text-white",
                RISK_BADGE[report.riskLevel],
              )}
            >
              <span className="h-2 w-2 animate-pulse rounded-full bg-white" />
              {tRisk(report.riskLevel)}
            </span>
            {delta !== null ? (
              <span
                className={cn(
                  "inline-flex items-center gap-1 text-theme-sm font-semibold",
                  delta > 0 ? "text-success-600 dark:text-success-400" : delta < 0 ? "text-error-600 dark:text-error-400" : "text-gray-500",
                )}
              >
                {delta > 0 ? <ArrowUpIcon className="h-4 w-4" /> : delta < 0 ? <ArrowDownIcon className="h-4 w-4" /> : null}
                {t("delta", { delta: delta > 0 ? `+${delta}` : String(delta) })}
              </span>
            ) : (
              <span className="text-theme-sm text-gray-500 dark:text-gray-400">{t("firstAudit")}</span>
            )}
          </div>

          <div>
            <h2 className="truncate text-title-sm font-bold text-gray-900 dark:text-white">{report.repoName}</h2>
            <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 font-mono text-theme-xs text-gray-500 dark:text-gray-400">
              <span>{shortSha(report.commitSha)}</span>
              {scanned && <span>{t("scanned", { time: scanned })}</span>}
              <span>{t("schema", { version: report.schemaVersion })}</span>
            </p>
          </div>

          {coverage.known && coverage.degraded.length > 0 && (
            <div
              role="status"
              className="rounded-xl border border-warning-300 bg-warning-50 px-4 py-3 text-theme-sm text-warning-800 dark:border-warning-500/30 dark:bg-warning-500/10 dark:text-warning-300"
            >
              <p className="font-semibold">
                {coverage.meaningless
                  ? t("coverageNone")
                  : t("coveragePartial", { completed: coverage.completed, total: coverage.total })}
              </p>
              <p className="mt-0.5 text-theme-xs opacity-90">
                {coverage.degraded
                  .map((s) => `${stepLabel(s.name)} : ${tSteps(`status.${s.status}`).toLowerCase()}`)
                  .join(" · ")}
              </p>
            </div>
          )}

          {/* Severity distribution */}
          <div>
            <div className="mb-2 flex items-baseline justify-between">
              <span className="text-theme-sm font-medium text-gray-700 dark:text-gray-300">
                {t("findings", { count: total })}
              </span>
              <span className="text-theme-xs text-gray-500 dark:text-gray-400">
                {t("sources", { sast: split.static, dast: split.dynamic, ml: split.ml })}
                {split.verified > 0 && ` · ${t("verified", { count: split.verified })}`}
              </span>
            </div>
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
              {total > 0 &&
                (["critical", "high", "medium", "low", "info"] as const).map((severity) =>
                  report.counts[severity] > 0 ? (
                    <div
                      key={severity}
                      className={cn("h-full transition-all duration-700", SEVERITY_TONE[severity].solid)}
                      style={{ width: `${(report.counts[severity] / total) * 100}%` }}
                      title={`${tSeverity(severity)}: ${report.counts[severity]}`}
                    />
                  ) : null,
                )}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              {(["critical", "high", "medium", "low", "info"] as const).map((severity) => (
                <span key={severity} className="inline-flex items-center gap-1.5 text-theme-xs text-gray-600 dark:text-gray-400">
                  <span className={cn("h-2 w-2 rounded-full", SEVERITY_TONE[severity].solid)} />
                  {tSeverity(severity)}
                  <span className="font-semibold text-gray-800 dark:text-white/90">{report.counts[severity]}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
