"use client";

import { splitUnifiedDiff } from "@/utils/audit/diff";
import type { AuditReport, Vulnerability } from "@/utils/audit/types";
import { useTranslations } from "next-intl";
import React, { useMemo, useState } from "react";
import AuditReportGate from "./AuditReportGate";
import DiffLines from "./DiffLines";
import { EvolutionPanel } from "./EvolutionPanel";
import RefreshButton from "./RefreshButton";

type PatchedVulnerability = Vulnerability & {
  remediation: NonNullable<Vulnerability["remediation"]> & { patch: string };
};

function hasPatch(vulnerability: Vulnerability): vulnerability is PatchedVulnerability {
  return (
    vulnerability.remediation?.status === "generated" &&
    vulnerability.remediation.patch !== ""
  );
}

function DiffContent({
  report,
  refresh,
  refreshing,
}: {
  report: AuditReport;
  refresh: () => void;
  refreshing: boolean;
}) {
  const t = useTranslations("security.diff");

  const patched = useMemo(
    () => report.vulnerabilities.filter(hasPatch),
    [report.vulnerabilities],
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = patched.find((item) => item.id === selectedId) ?? patched[0] ?? null;
  const split = selected ? splitUnifiedDiff(selected.remediation.patch) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
            {t("title")}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {t("subtitle")}
          </p>
        </div>
        <RefreshButton onClick={refresh} refreshing={refreshing} />
      </div>

      {report.evolution ? (
        <EvolutionPanel evolution={report.evolution} />
      ) : (
        <p className="rounded-2xl border border-gray-200 bg-white p-5 text-sm text-gray-500 dark:border-gray-800 dark:bg-white/3 dark:text-gray-400">
          {t("firstAudit")}
        </p>
      )}

      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
            {t("patchesTitle")}
          </h3>
          {patched.length > 0 && (
            <select
              aria-label={t("selectPatch")}
              value={selected?.id ?? ""}
              onChange={(event) => setSelectedId(event.target.value)}
              className="max-w-full rounded-xl border border-gray-300 bg-gray-50 px-4 py-2 text-xs font-medium text-gray-700 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
            >
              {patched.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.cwe} — {item.line ? `${item.file}:${item.line}` : item.file}
                </option>
              ))}
            </select>
          )}
        </div>

        {selected === null ? (
          <p className="rounded-2xl border border-gray-200 bg-white p-5 text-sm text-gray-500 dark:border-gray-800 dark:bg-white/3 dark:text-gray-400">
            {t("noPatches")}
          </p>
        ) : split ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="overflow-x-auto rounded-2xl border border-error-200 bg-gray-900 p-4 font-mono text-xs text-gray-200 dark:border-error-500/30">
              <div className="mb-3 border-b border-gray-800 pb-3 font-semibold text-error-400">
                {t("before")}
              </div>
              <pre className="leading-relaxed">{split.before}</pre>
            </div>
            <div className="overflow-x-auto rounded-2xl border border-success-200 bg-gray-900 p-4 font-mono text-xs text-gray-200 dark:border-success-500/30">
              <div className="mb-3 border-b border-gray-800 pb-3 font-semibold text-success-400">
                {t("after")}
              </div>
              <pre className="leading-relaxed">{split.after}</pre>
            </div>
          </div>
        ) : (
          <DiffLines patch={selected.remediation.patch} />
        )}

        {selected?.remediation.explanation && (
          <p className="text-sm leading-relaxed whitespace-pre-wrap text-gray-600 dark:text-gray-400">
            {selected.remediation.explanation}
          </p>
        )}
      </div>
    </div>
  );
}

export function SecurityDiffViewer() {
  return (
    <AuditReportGate>
      {({ report, refresh, refreshing }) => (
        <DiffContent report={report} refresh={refresh} refreshing={refreshing} />
      )}
    </AuditReportGate>
  );
}
