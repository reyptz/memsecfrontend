"use client";

import ComponentCard from "@/components/common/ComponentCard";
import Button from "@/components/ui/button/Button";
import { Link } from "@/i18n/navigation";
import { formatRelativeTime, shortSha } from "@/utils/audit/format";
import type { AuditReport } from "@/utils/audit/types";
import { useLocale, useTranslations } from "next-intl";
import React from "react";
import AuditReportGate from "./AuditReportGate";
import RefreshButton from "./RefreshButton";

function download(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/** RFC 4180 field: quoted, inner quotes doubled; leading =+-@ neutralised for spreadsheets. */
function csvField(value: string | number | null): string {
  let text = value === null ? "" : String(value);
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function toCsv(report: AuditReport): string {
  const header = [
    "severity",
    "cwe",
    "file",
    "line",
    "owasp_id",
    "owasp_name",
    "mitre_id",
    "mitre_name",
    "mitre_tactic",
    "source",
    "tool",
    "confidence",
    "detection_status",
    "ml_true_positive_probability",
    "ml_priority_label",
    "ai_patch",
  ];
  const rows = report.vulnerabilities.map((v) =>
    [
      v.severity,
      v.cwe,
      v.file,
      v.line,
      v.owaspId,
      v.owaspName,
      v.mitreId,
      v.mitreName,
      v.mitreTactic,
      v.source,
      v.tool,
      v.confidence,
      v.detectionStatus,
      v.ml?.probability ?? null,
      v.ml?.label ?? null,
      v.remediation?.status ?? "none",
    ]
      .map(csvField)
      .join(","),
  );
  return [header.join(","), ...rows].join("\r\n");
}

function baseName(report: AuditReport): string {
  const repo = report.repoName.replace(/[^\w.-]+/g, "_") || "audit";
  return `${repo}-${shortSha(report.commitSha)}`;
}

function Export({ report }: { report: AuditReport }) {
  const t = useTranslations("security.export");
  const locale = useLocale();
  const scanned = formatRelativeTime(report.createdAt, locale);

  return (
    <ComponentCard title={t("title")} desc={t("subtitle")}>
      <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs text-gray-400">{t("repository")}</dt>
          <dd className="truncate font-medium text-gray-800 dark:text-white/90">{report.repoName}</dd>
        </div>
        <div>
          <dt className="text-xs text-gray-400">{t("commit")}</dt>
          <dd className="font-mono text-gray-800 dark:text-white/90">{shortSha(report.commitSha)}</dd>
        </div>
        <div>
          <dt className="text-xs text-gray-400">{t("score")}</dt>
          <dd className="font-medium text-gray-800 dark:text-white/90">{report.score}/100</dd>
        </div>
        <div>
          <dt className="text-xs text-gray-400">{t("scanned")}</dt>
          <dd className="font-medium text-gray-800 dark:text-white/90">{scanned ?? "—"}</dd>
        </div>
      </dl>

      <div className="flex flex-wrap gap-3 pt-2">
        <Button
          size="sm"
          onClick={() =>
            download(`${baseName(report)}.json`, JSON.stringify(report.raw, null, 2), "application/json")
          }
        >
          {t("json")}
        </Button>
        <Link
          href="/security/report"
          className="inline-flex items-center rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/3"
        >
          {t("executive")}
        </Link>
        <Button
          size="sm"
          variant="outline"
          disabled={report.vulnerabilities.length === 0}
          onClick={() => download(`${baseName(report)}.csv`, toCsv(report), "text/csv;charset=utf-8")}
        >
          {t("csv", { count: report.vulnerabilities.length })}
        </Button>
      </div>
    </ComponentCard>
  );
}

export function ReportExport() {
  return (
    <AuditReportGate>
      {({ report, refresh, refreshing }) => (
        <div className="space-y-4">
          <div className="flex justify-end">
            <RefreshButton onClick={refresh} refreshing={refreshing} />
          </div>
          <Export report={report} />
        </div>
      )}
    </AuditReportGate>
  );
}
