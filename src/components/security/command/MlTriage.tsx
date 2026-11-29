"use client";

import { buildMlTriage, ML_LABELS, SEVERITY_WEIGHT } from "@/utils/audit/insights";
import type { AuditReport, Severity } from "@/utils/audit/types";
import type { ApexOptions } from "apexcharts";
import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import React, { useMemo } from "react";
import Panel from "./Panel";

const ReactApexChart = dynamic(() => import("react-apexcharts"), { ssr: false });

const SEVERITY_ORDER: Severity[] = ["critical", "high", "medium", "low", "info"];
// error-500, orange-500, warning-500, success-500, gray-400 (@theme palette).
const SEVERITY_HEX: Record<Severity, string> = {
  critical: "#F04438",
  high: "#FB6514",
  medium: "#F79009",
  low: "#12B76A",
  info: "#98A2B3",
};

const LABEL_TONE: Record<(typeof ML_LABELS)[number], string> = {
  haute_priorité: "text-error-600 dark:text-error-400",
  critique_conservée: "text-orange-600 dark:text-orange-400",
  à_vérifier: "text-warning-600 dark:text-warning-400",
  faux_positif_probable: "text-gray-500 dark:text-gray-400",
};

/**
 * Severity × ML true-positive probability: where the backend's Random Forest
 * places each finding. Top-right = fix first; bottom-left = likely noise.
 * The model never hides a CRITICAL: it only reorders.
 */
export default function MlTriage({ report }: { report: AuditReport }) {
  const t = useTranslations("security.command.ml");
  const tSeverity = useTranslations("security.severity");
  const tLabels = useTranslations("security.drawer.ml.labels");
  const { scored, byLabel } = buildMlTriage(report);

  const series = useMemo(
    () =>
      SEVERITY_ORDER.map((severity) => ({
        name: tSeverity(severity),
        data: scored
          .filter((v) => v.severity === severity)
          // Small deterministic jitter so identical points stay distinguishable.
          .map((v, i) => ({
            x: Math.round((v.ml?.probability ?? 0) * 1000) / 10,
            y: SEVERITY_WEIGHT[severity] + ((i % 5) - 2) * 0.06,
          })),
      })).filter((s) => s.data.length > 0),
    [scored, tSeverity],
  );

  const options: ApexOptions = useMemo(
    () => ({
      chart: { type: "scatter", toolbar: { show: false }, zoom: { enabled: false }, fontFamily: "Outfit, sans-serif", background: "transparent" },
      colors: SEVERITY_ORDER.filter((s) => scored.some((v) => v.severity === s)).map((s) => SEVERITY_HEX[s]),
      markers: { size: 7, strokeWidth: 0, fillOpacity: 0.85 },
      grid: { borderColor: "rgba(152,162,179,0.15)" },
      legend: { show: false },
      xaxis: {
        min: 0,
        max: 100,
        tickAmount: 4,
        title: { text: t("x") },
        labels: { formatter: (v: string) => `${Math.round(Number(v))}%` },
      },
      yaxis: {
        min: -0.5,
        max: 4.5,
        tickAmount: 5,
        labels: {
          formatter: (v: number) => {
            const severity = SEVERITY_ORDER.find((s) => SEVERITY_WEIGHT[s] === Math.round(v));
            return severity ? tSeverity(severity) : "";
          },
        },
      },
      annotations: {
        xaxis: [
          {
            x: 70,
            borderColor: "#F04438",
            strokeDashArray: 4,
            label: {
              text: t("threshold"),
              orientation: "horizontal",
              position: "bottom",
              offsetY: 18,
              style: { background: "#F04438", color: "#fff", fontSize: "10px" },
            },
          },
        ],
      },
      tooltip: { theme: "dark", y: { formatter: () => "" }, x: { formatter: (v: number) => `${v}%` } },
    }),
    [scored, t, tSeverity],
  );

  return (
    <Panel title={t("title")} subtitle={t("subtitle", { count: scored.length })}>
      {scored.length === 0 ? (
        <p className="py-10 text-center text-theme-sm text-gray-500 dark:text-gray-400">{t("none")}</p>
      ) : (
        <>
          <div className="-mx-2">
            <ReactApexChart options={options} series={series} type="scatter" height={240} />
          </div>
          <dl className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {ML_LABELS.map((label) => (
              <div key={label} className="rounded-lg bg-gray-50 px-3 py-2 dark:bg-white/3">
                <dt className="text-[11px] text-gray-500 dark:text-gray-400">{tLabels(label)}</dt>
                <dd className={`text-lg font-bold ${LABEL_TONE[label]}`}>{byLabel[label]}</dd>
              </div>
            ))}
          </dl>
          {report.mlModel && (
            <p className="mt-3 text-theme-xs text-gray-400">
              {t("model", {
                name: report.mlModel.name ?? "ML",
                version: report.mlModel.version ?? "?",
                precision: report.mlModel.precision?.toFixed(2) ?? "?",
                recall: report.mlModel.recall?.toFixed(2) ?? "?",
              })}
            </p>
          )}
        </>
      )}
    </Panel>
  );
}
