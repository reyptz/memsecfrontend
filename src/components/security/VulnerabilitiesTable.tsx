"use client";

import Badge from "@/components/ui/badge/Badge";
import type { AuditReport, FindingSource, Severity, Vulnerability } from "@/utils/audit/types";
import { SEVERITIES } from "@/utils/audit/types";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import React, { useEffect, useMemo, useRef, useState } from "react";
import AuditReportGate from "./AuditReportGate";
import { LLMPromptDrawer } from "./LLMPromptDrawer";
import RefreshButton from "./RefreshButton";
import SeverityBadge from "./SeverityBadge";

const PAGE_SIZE = 25;

function matches(vulnerability: Vulnerability, query: string): boolean {
  if (query === "") return true;
  return [
    vulnerability.cwe,
    vulnerability.owaspId,
    vulnerability.owaspName,
    vulnerability.mitreId,
    vulnerability.mitreName,
    vulnerability.mitreTactic,
    vulnerability.file,
    vulnerability.title,
    vulnerability.tool,
  ].some((field) => field?.toLowerCase().includes(query));
}

function VulnerabilitiesList({
  report,
  refresh,
  refreshing,
}: {
  report: AuditReport;
  refresh: () => void;
  refreshing: boolean;
}) {
  const t = useTranslations("security.vulnerabilities");
  const tSeverity = useTranslations("security.severity");

  // Deep links from the command center / palette: ?q=, ?severity=, ?v=<finding id>.
  const params = useSearchParams();
  const initialSeverity = params.get("severity");
  const [search, setSearch] = useState(params.get("q") ?? "");
  const [severityFilter, setSeverityFilter] = useState<Severity | "all">(
    (SEVERITIES as readonly string[]).includes(initialSeverity ?? "") ? (initialSeverity as Severity) : "all",
  );
  const [sourceFilter, setSourceFilter] = useState<FindingSource | "verified" | "all">("all");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selectedId, setSelectedId] = useState<string | null>(params.get("v"));
  const [cursor, setCursor] = useState(0);
  const searchRef = useRef<HTMLInputElement>(null);
  const tableRef = useRef<HTMLTableSectionElement>(null);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return report.vulnerabilities.filter(
      (vulnerability) =>
        (severityFilter === "all" || vulnerability.severity === severityFilter) &&
        (sourceFilter === "all" ||
          (sourceFilter === "verified" ? vulnerability.dynamicallyVerified : vulnerability.source === sourceFilter)) &&
        matches(vulnerability, query),
    );
  }, [report.vulnerabilities, search, severityFilter, sourceFilter]);

  const visible = filtered.slice(0, visibleCount);
  const selected =
    report.vulnerabilities.find((item) => item.id === selectedId) ?? null;
  const activeRow = Math.min(cursor, Math.max(0, visible.length - 1));
  const selectedIndex = selected ? filtered.findIndex((item) => item.id === selected.id) : -1;
  // Moves the drawer within the filtered list; reveals more rows when needed.
  const openAt = (index: number) => {
    const item = filtered[index];
    if (!item) return;
    if (index >= visibleCount) setVisibleCount(index + 1);
    setCursor(index);
    setSelectedId(item.id);
  };

  const sourceCounts = useMemo(() => {
    const counts = { static: 0, dynamic: 0, ml: 0, verified: 0 };
    for (const v of report.vulnerabilities) {
      if (v.source) counts[v.source] += 1;
      if (v.dynamicallyVerified) counts.verified += 1;
    }
    return counts;
  }, [report.vulnerabilities]);

  // Keyboard triage: j/k or arrows move, Enter/o opens, / focuses search.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (selected || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const typing = target?.closest("input, textarea, select, [contenteditable=true]");
      if (event.key === "/" && !typing) {
        event.preventDefault();
        searchRef.current?.focus();
        return;
      }
      if (typing) {
        if (event.key === "Escape" || event.key === "ArrowDown") target?.blur();
        return;
      }
      if (event.key === "j" || event.key === "ArrowDown") {
        event.preventDefault();
        setCursor((i) => Math.min(visible.length - 1, i + 1));
      } else if (event.key === "k" || event.key === "ArrowUp") {
        event.preventDefault();
        setCursor((i) => Math.max(0, i - 1));
      } else if ((event.key === "Enter" || event.key === "o") && visible[activeRow]) {
        event.preventDefault();
        setSelectedId(visible[activeRow].id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeRow, selected, visible]);

  useEffect(() => {
    tableRef.current?.querySelector<HTMLElement>(`[data-row="${activeRow}"]`)?.scrollIntoView({ block: "nearest" });
  }, [activeRow]);

  return (
    <div className="space-y-6">
      {/* Controls bar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/3 sm:flex-row sm:items-center sm:justify-between">
        <input
          ref={searchRef}
          type="search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setVisibleCount(PAGE_SIZE);
          }}
          placeholder={t("searchPlaceholder")}
          aria-label={t("searchPlaceholder")}
          className="w-full max-w-md flex-1 rounded-xl border border-gray-300 bg-gray-50 px-4 py-2 text-sm text-gray-800 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white"
        />

        <div className="flex items-center gap-3">
          <label
            htmlFor="severity-filter"
            className="text-xs font-medium text-gray-500 dark:text-gray-400"
          >
            {t("severityLabel")}
          </label>
          <select
            id="severity-filter"
            value={severityFilter}
            onChange={(event) => {
              setSeverityFilter(event.target.value as Severity | "all");
              setVisibleCount(PAGE_SIZE);
            }}
            className="rounded-xl border border-gray-300 bg-gray-50 px-3 py-2 text-xs font-medium text-gray-700 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
          >
            <option value="all">{t("allSeverities")}</option>
            {SEVERITIES.map((severity) => (
              <option key={severity} value={severity}>
                {tSeverity(severity)}
              </option>
            ))}
          </select>
          <RefreshButton onClick={refresh} refreshing={refreshing} />
        </div>
      </div>

      {/* Engine filter chips */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t("sourceFilter")}>
        {(
          [
            ["all", report.vulnerabilities.length],
            ["static", sourceCounts.static],
            ["dynamic", sourceCounts.dynamic],
            ["ml", sourceCounts.ml],
            ["verified", sourceCounts.verified],
          ] as const
        ).map(([key, count]) =>
          key !== "all" && count === 0 ? null : (
            <button
              key={key}
              type="button"
              aria-pressed={sourceFilter === key}
              onClick={() => {
                setSourceFilter(key);
                setVisibleCount(PAGE_SIZE);
                setCursor(0);
              }}
              className={`rounded-full px-3 py-1 text-xs font-medium ring-1 transition ${
                sourceFilter === key
                  ? "bg-brand-500 text-white ring-brand-500"
                  : "bg-white text-gray-600 ring-gray-200 hover:ring-brand-300 dark:bg-gray-900 dark:text-gray-300 dark:ring-gray-700"
              }`}
            >
              {t(`chips.${key}`)} <span className="opacity-70">{count}</span>
            </button>
          ),
        )}
        <span className="ms-auto hidden text-[11px] text-gray-400 md:inline">{t("shortcuts")}</span>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-theme-xs dark:border-gray-800 dark:bg-white/3">
        {filtered.length === 0 ? (
          <p className="px-6 py-14 text-center text-sm text-gray-500 dark:text-gray-400">
            {report.vulnerabilities.length === 0 ? t("none") : t("noMatch")}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead className="border-b border-gray-100 bg-gray-50 dark:border-gray-800 dark:bg-gray-800/50">
                <tr className="text-start text-xs font-semibold text-gray-500 dark:text-gray-400">
                  <th className="py-3.5 ps-6 text-start">{t("columns.vulnerability")}</th>
                  <th className="px-4 py-3.5 text-start">{t("columns.standards")}</th>
                  <th className="px-4 py-3.5 text-start">{t("columns.severity")}</th>
                  <th className="px-4 py-3.5 text-start">{t("columns.location")}</th>
                  <th className="py-3.5 pe-6 text-end">{t("columns.action")}</th>
                </tr>
              </thead>
              <tbody ref={tableRef} className="divide-y divide-gray-100 dark:divide-gray-800">
                {visible.map((item, index) => {
                  const remediation = item.remediation;
                  const hasPatch =
                    remediation?.status === "generated" &&
                    remediation.patch !== "";
                  return (
                    <tr
                      key={item.id}
                      data-row={index}
                      aria-selected={index === activeRow}
                      className={`cursor-pointer border-s-2 transition hover:bg-gray-50/80 dark:hover:bg-white/2 ${
                        index === activeRow ? "border-brand-500 bg-brand-500/5 dark:bg-brand-500/10" : "border-transparent"
                      }`}
                      onClick={() => {
                        setCursor(index);
                        setSelectedId(item.id);
                      }}
                    >
                      <td className="py-4 ps-6 pe-4">
                        <div className="font-semibold text-gray-800 dark:text-white">
                          {item.cwe}
                          {item.owaspName && ` — ${item.owaspName}`}
                        </div>
                        {(remediation?.explanation || item.message || item.mitreName) && (
                          <div className="mt-0.5 max-w-lg truncate text-xs text-gray-400">
                            {remediation?.explanation || item.message || item.mitreName}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="flex flex-wrap gap-1.5">
                          {item.source && (
                            <Badge size="sm" color={item.dynamicallyVerified ? "error" : "dark"}>
                              {t(`source.${item.source}`)}
                            </Badge>
                          )}
                          {item.owaspId && (
                            <Badge size="sm" color="primary">
                              {item.owaspId}
                            </Badge>
                          )}
                          {item.mitreId && (
                            <Badge size="sm" color="light">
                              {item.mitreId}
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <SeverityBadge severity={item.severity} size="sm">
                          {item.baseScore !== null &&
                            ` (${t("scoreImpact", { points: item.baseScore })})`}
                        </SeverityBadge>
                      </td>
                      <td className="max-w-64 truncate px-4 py-4 font-mono text-xs text-gray-500 dark:text-gray-400">
                        <span title={`${item.file}:${item.line}`}>
                          {item.line ? `${item.file}:${item.line}` : item.file}
                        </span>
                      </td>
                      <td className="py-4 pe-6 text-end whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelectedId(item.id);
                          }}
                          className="rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-medium text-brand-500 transition hover:text-brand-600 dark:bg-brand-500/10"
                        >
                          {hasPatch
                            ? t("viewFix")
                            : remediation?.status === "failed"
                              ? t("patchFailed")
                              : t("viewDetails")}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {filtered.length > 0 && (
          <div className="flex items-center justify-between gap-3 border-t border-gray-100 px-6 py-3 text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
            <span>
              {t("shown", { shown: visible.length, total: filtered.length })}
            </span>
            {visible.length < filtered.length && (
              <button
                type="button"
                onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                className="font-medium text-brand-500 hover:text-brand-600 dark:text-brand-400"
              >
                {t("showMore", {
                  count: Math.min(PAGE_SIZE, filtered.length - visible.length),
                })}
              </button>
            )}
          </div>
        )}
      </div>

      <LLMPromptDrawer
        vulnerability={selected}
        isOpen={selected !== null}
        onClose={() => setSelectedId(null)}
        position={selectedIndex >= 0 ? { index: selectedIndex, total: filtered.length } : undefined}
        onPrev={() => selectedIndex > 0 && openAt(selectedIndex - 1)}
        onNext={() => selectedIndex >= 0 && selectedIndex < filtered.length - 1 && openAt(selectedIndex + 1)}
        repo={{ name: report.repoName, commitSha: report.commitSha }}
      />
    </div>
  );
}

export function VulnerabilitiesTable() {
  return (
    <AuditReportGate>
      {({ report, refresh, refreshing }) => (
        <VulnerabilitiesList
          report={report}
          refresh={refresh}
          refreshing={refreshing}
        />
      )}
    </AuditReportGate>
  );
}
