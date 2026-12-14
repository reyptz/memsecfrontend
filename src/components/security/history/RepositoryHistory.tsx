"use client";

import Badge from "@/components/ui/badge/Badge";
import { Link } from "@/i18n/navigation";
import { compareAudits, type AuditDiff } from "@/utils/audit/compare";
import { formatRelativeTime, shortSha } from "@/utils/audit/format";
import { normalizeReport } from "@/utils/audit/normalize";
import type { AuditReport, Severity, Vulnerability } from "@/utils/audit/types";
import { cn } from "@/utils";
import type { ApexOptions } from "apexcharts";
import { useLocale, useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import Panel, { SEVERITY_TONE } from "../command/Panel";
import SeverityBadge from "../SeverityBadge";

const ReactApexChart = dynamic(() => import("react-apexcharts"), { ssr: false });

type Scan = {
  id: string;
  status: "queued" | "running" | "succeeded" | "failed";
  commitSha: string | null;
  score: number | null;
  error: string | null;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
};

type Repo = { id: string; name: string; url: string; branch: string };

type Load<T> = { status: "loading" } | { status: "error" } | { status: "ready"; data: T };

const STATUS_COLOR = { queued: "light", running: "info", succeeded: "success", failed: "error" } as const;

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { cache: "no-store", signal });
  if (response.status === 401) {
    window.location.assign("/signin");
    throw new Error("unauthenticated");
  }
  if (!response.ok) throw new Error(String(response.status));
  return (await response.json()) as T;
}

function duration(scan: Scan): string {
  if (!scan.startedAt || !scan.finishedAt) return "—";
  const s = Math.max(0, Math.round((Date.parse(scan.finishedAt) - Date.parse(scan.startedAt)) / 1000));
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`;
}

function FindingList({ title, tone, items }: { title: string; tone: string; items: Vulnerability[] }) {
  const t = useTranslations("security.history");
  return (
    <div className="min-w-0 rounded-xl border border-gray-200 dark:border-gray-800">
      <div className={cn("flex items-center justify-between rounded-t-xl px-4 py-2.5 text-theme-sm font-semibold", tone)}>
        <span>{title}</span>
        <span className="font-mono">{items.length}</span>
      </div>
      {items.length === 0 ? (
        <p className="px-4 py-6 text-center text-theme-xs text-gray-400">{t("noneInList")}</p>
      ) : (
        <ul className="custom-scrollbar max-h-80 divide-y divide-gray-100 overflow-y-auto dark:divide-gray-800">
          {items.map((v) => (
            <li key={`${v.cwe}|${v.file}|${v.line}`} className="flex items-center gap-3 px-4 py-2 text-theme-xs">
              <SeverityBadge severity={v.severity} size="sm" />
              <span className="shrink-0 font-semibold text-gray-800 dark:text-white/90">{v.cwe}</span>
              <span className="min-w-0 truncate font-mono text-gray-500 dark:text-gray-400" title={`${v.file}:${v.line}`}>
                {v.line ? `${v.file}:${v.line}` : v.file}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Comparison({ diff, base, target }: { diff: AuditDiff; base: AuditReport; target: AuditReport }) {
  const t = useTranslations("security.history");
  const tSeverity = useTranslations("security.severity");
  const sign = (n: number) => (n > 0 ? `+${n}` : String(n));
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-gray-50 p-4 dark:bg-white/3">
          <p className="text-theme-xs text-gray-500 dark:text-gray-400">{t("score")}</p>
          <p className="mt-1 text-title-sm font-bold text-gray-900 dark:text-white">
            {base.score} → {target.score}{" "}
            <span
              className={cn(
                "text-theme-sm",
                diff.scoreDelta > 0 ? "text-success-600 dark:text-success-400" : diff.scoreDelta < 0 ? "text-error-600 dark:text-error-400" : "text-gray-400",
              )}
            >
              ({sign(diff.scoreDelta)})
            </span>
          </p>
        </div>
        <div className="rounded-xl bg-gray-50 p-4 sm:col-span-2 dark:bg-white/3">
          <p className="text-theme-xs text-gray-500 dark:text-gray-400">{t("bySeverity")}</p>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
            {(Object.keys(diff.severityDelta) as Severity[]).map((s) => (
              <span key={s} className="inline-flex items-center gap-1.5 text-theme-sm text-gray-700 dark:text-gray-300">
                <span className={cn("h-2 w-2 rounded-full", SEVERITY_TONE[s].solid)} />
                {tSeverity(s)}
                <span
                  className={cn(
                    "font-mono font-semibold",
                    diff.severityDelta[s] > 0 ? "text-error-600 dark:text-error-400" : diff.severityDelta[s] < 0 ? "text-success-600 dark:text-success-400" : "text-gray-400",
                  )}
                >
                  {sign(diff.severityDelta[s])}
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <FindingList title={t("introduced")} tone="bg-error-500/10 text-error-700 dark:text-error-300" items={diff.introduced} />
        <FindingList title={t("fixed")} tone="bg-success-500/10 text-success-700 dark:text-success-300" items={diff.fixed} />
        <FindingList title={t("persisting")} tone="bg-gray-100 text-gray-700 dark:bg-white/5 dark:text-gray-300" items={diff.persisting} />
      </div>
    </div>
  );
}

type BackendReport = {
  reportId: string;
  commitSha: string | null;
  score: number | null;
  riskLevel: string | null;
  totalFindings: number | null;
  createdAt: string | null;
};

function toBackendReport(raw: unknown): BackendReport | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.reportId !== "string") return null;
  return {
    reportId: r.reportId,
    commitSha: typeof r.commitSha === "string" ? r.commitSha : null,
    score: typeof r.score === "number" ? r.score : null,
    riskLevel: typeof r.riskLevel === "string" ? r.riskLevel : null,
    totalFindings: typeof r.totalFindings === "number" ? r.totalFindings : null,
    createdAt: typeof r.createdAt === "string" ? r.createdAt : null,
  };
}

/** The backend's own report store for this repository (`GET /api/reports`), keyed by report_id. */
function BackendReports({ repositoryId }: { repositoryId: string }) {
  const t = useTranslations("security.history.reports");
  const tRisk = useTranslations("security.risk");
  const locale = useLocale();
  const [items, setItems] = useState<BackendReport[] | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);

  const fetchPage = useCallback(
    async (cursor: string | null, signal?: AbortSignal) => {
      const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : "";
      const raw = await getJson<{ items?: unknown; nextCursor?: unknown }>(
        `/api/repositories/${repositoryId}/reports${query}`,
        signal,
      );
      return {
        items: Array.isArray(raw.items)
          ? raw.items.map(toBackendReport).filter((r): r is BackendReport => r !== null)
          : [],
        nextCursor: typeof raw.nextCursor === "string" ? raw.nextCursor : null,
      };
    },
    [repositoryId],
  );

  useEffect(() => {
    const controller = new AbortController();
    setItems(null);
    setFailed(false);
    fetchPage(null, controller.signal)
      .then((page) => {
        setItems(page.items);
        setNextCursor(page.nextCursor);
      })
      .catch(() => !controller.signal.aborted && setFailed(true));
    return () => controller.abort();
  }, [fetchPage]);

  const more = async () => {
    if (!nextCursor) return;
    setPending(true);
    try {
      const page = await fetchPage(nextCursor);
      setItems((current) => [...(current ?? []), ...page.items]);
      setNextCursor(page.nextCursor);
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  };

  return (
    <Panel title={t("title")} subtitle={t("subtitle")}>
      {failed ? (
        <p className="text-theme-sm text-error-600 dark:text-error-400">{t("failed")}</p>
      ) : items === null ? (
        <div className="h-40 animate-pulse rounded-xl bg-gray-100 dark:bg-white/5" />
      ) : items.length === 0 ? (
        <p className="py-10 text-center text-theme-sm text-gray-500 dark:text-gray-400">{t("empty")}</p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-start text-theme-sm">
              <thead>
                <tr className="text-theme-xs text-gray-500 dark:text-gray-400">
                  <th className="pb-2 text-start font-medium">{t("col.report")}</th>
                  <th className="pb-2 text-start font-medium">{t("col.commit")}</th>
                  <th className="pb-2 text-start font-medium">{t("col.score")}</th>
                  <th className="pb-2 text-start font-medium">{t("col.risk")}</th>
                  <th className="pb-2 text-start font-medium">{t("col.findings")}</th>
                  <th className="pb-2 text-start font-medium">{t("col.when")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {items.map((report) => (
                  <tr key={report.reportId} className="align-top">
                    <td className="py-2.5 pe-3">
                      <span className="block max-w-40 truncate font-mono text-theme-xs text-gray-600 dark:text-gray-300" title={report.reportId}>
                        {report.reportId}
                      </span>
                    </td>
                    <td className="py-2.5 pe-3 font-mono text-theme-xs">
                      {report.commitSha ? shortSha(report.commitSha) : "—"}
                    </td>
                    <td className="py-2.5 pe-3 font-semibold text-gray-800 dark:text-white/90">{report.score ?? "—"}</td>
                    <td className="py-2.5 pe-3 text-gray-600 dark:text-gray-300">
                      {report.riskLevel && tRisk.has(report.riskLevel) ? tRisk(report.riskLevel) : report.riskLevel ?? "—"}
                    </td>
                    <td className="py-2.5 pe-3 text-gray-500 dark:text-gray-400">{report.totalFindings ?? "—"}</td>
                    <td className="py-2.5 text-gray-500 dark:text-gray-400">
                      {formatRelativeTime(report.createdAt, locale) ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {nextCursor && (
            <div className="mt-4 flex justify-center">
              <button
                type="button"
                onClick={() => void more()}
                disabled={pending}
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-theme-sm font-medium text-gray-600 transition hover:border-brand-400 hover:text-brand-500 disabled:opacity-60 dark:border-gray-700 dark:text-gray-300"
              >
                {pending ? t("loading") : t("loadMore")}
              </button>
            </div>
          )}
        </>
      )}
    </Panel>
  );
}

export default function RepositoryHistory({ id }: { id: string }) {
  const t = useTranslations("security.history");
  const locale = useLocale();
  const [repo, setRepo] = useState<Load<Repo>>({ status: "loading" });
  const [scans, setScans] = useState<Load<Scan[]>>({ status: "loading" });
  const [baseId, setBaseId] = useState<string | null>(null);
  const [targetId, setTargetId] = useState<string | null>(null);
  const [reports, setReports] = useState<Record<string, AuditReport | "error">>({});

  useEffect(() => {
    const controller = new AbortController();
    getJson<Repo>(`/api/repositories/${id}`, controller.signal)
      .then((data) => setRepo({ status: "ready", data }))
      .catch(() => !controller.signal.aborted && setRepo({ status: "error" }));
    getJson<Scan[]>(`/api/repositories/${id}/scans`, controller.signal)
      .then((data) => setScans({ status: "ready", data }))
      .catch(() => !controller.signal.aborted && setScans({ status: "error" }));
    return () => controller.abort();
  }, [id]);

  const succeeded = useMemo(
    () => (scans.status === "ready" ? scans.data.filter((s) => s.status === "succeeded" && s.score !== null) : []),
    [scans],
  );
  // Default comparison: the two most recent successful audits.
  const target = targetId ?? succeeded[0]?.id ?? null;
  const base = baseId ?? succeeded[1]?.id ?? null;

  useEffect(() => {
    const controller = new AbortController();
    for (const scanId of [base, target]) {
      if (!scanId || reports[scanId]) continue;
      getJson<unknown>(`/api/repositories/${id}/scans/${scanId}`, controller.signal)
        .then((raw) => setReports((r) => ({ ...r, [scanId]: normalizeReport(raw) })))
        .catch(() => !controller.signal.aborted && setReports((r) => ({ ...r, [scanId]: "error" })));
    }
    return () => controller.abort();
  }, [base, target, id, reports]);

  const chronological = [...succeeded].reverse();
  const options: ApexOptions = useMemo(
    () => ({
      chart: { type: "area", toolbar: { show: false }, zoom: { enabled: false }, fontFamily: "Outfit, sans-serif", background: "transparent" },
      colors: ["#465FFF"],
      stroke: { curve: "smooth", width: 3 },
      fill: { type: "gradient", gradient: { opacityFrom: 0.45, opacityTo: 0.02 } },
      markers: { size: 5, strokeWidth: 0 },
      dataLabels: { enabled: false },
      grid: { borderColor: "rgba(152,162,179,0.15)" },
      yaxis: { min: 0, max: 100, tickAmount: 4 },
      // Time axis: two audits of the same commit stay two distinct points.
      xaxis: { type: "datetime", labels: { datetimeUTC: false } },
      annotations: { yaxis: [{ y: 80, borderColor: "#12B76A", strokeDashArray: 4, label: { text: t("goal"), style: { background: "#12B76A", color: "#fff" } } }] },
      tooltip: { theme: "dark", x: { format: "dd MMM HH:mm" } },
    }),
    [t],
  );

  if (repo.status === "error" || scans.status === "error") {
    return <p className="rounded-2xl bg-error-50 px-5 py-4 text-sm text-error-700 dark:bg-error-500/10 dark:text-error-400">{t("loadFailed")}</p>;
  }
  if (repo.status === "loading" || scans.status === "loading") {
    return <div className="h-72 animate-pulse rounded-2xl bg-gray-100 dark:bg-white/5" />;
  }

  const baseReport = base ? reports[base] : undefined;
  const targetReport = target ? reports[target] : undefined;
  const option = (s: Scan) => `${shortSha(s.commitSha ?? "")} · ${s.score}/100 · ${formatRelativeTime(s.finishedAt, locale) ?? ""}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-title-sm font-bold text-gray-900 dark:text-white">{repo.data.name}</h2>
          <p className="text-theme-sm text-gray-500 dark:text-gray-400">
            {t("branch", { branch: repo.data.branch })} · {t("audits", { count: succeeded.length })}
          </p>
        </div>
        <Link href="/security/repositories" className="text-theme-sm font-medium text-brand-500 hover:text-brand-600">
          {t("back")}
        </Link>
      </div>

      <Panel title={t("trend")} subtitle={t("trendSubtitle")}>
        {chronological.length === 0 ? (
          <p className="py-10 text-center text-theme-sm text-gray-500 dark:text-gray-400">{t("noAudit")}</p>
        ) : (
          <ReactApexChart options={options} series={[
              {
                name: t("score"),
                data: chronological.map((s) => ({ x: Date.parse(s.finishedAt ?? s.createdAt), y: s.score ?? 0 })),
              },
            ]} type="area" height={260} />
        )}
      </Panel>

      <Panel
        title={t("compare")}
        subtitle={succeeded.length < 2 ? t("needTwo") : t("compareSubtitle")}
        actions={
          succeeded.length >= 2 && (
            <div className="flex flex-wrap items-center gap-2 text-theme-xs">
              <select
                aria-label={t("base")}
                value={base ?? ""}
                onChange={(e) => setBaseId(e.target.value)}
                className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
              >
                {succeeded.map((s) => (
                  <option key={s.id} value={s.id}>{option(s)}</option>
                ))}
              </select>
              <span className="text-gray-400">→</span>
              <select
                aria-label={t("target")}
                value={target ?? ""}
                onChange={(e) => setTargetId(e.target.value)}
                className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
              >
                {succeeded.map((s) => (
                  <option key={s.id} value={s.id}>{option(s)}</option>
                ))}
              </select>
            </div>
          )
        }
      >
        {succeeded.length >= 2 &&
          (baseReport === "error" || targetReport === "error" ? (
            <p className="text-theme-sm text-error-600 dark:text-error-400">{t("reportFailed")}</p>
          ) : baseReport && targetReport ? (
            <Comparison diff={compareAudits(baseReport, targetReport)} base={baseReport} target={targetReport} />
          ) : (
            <div className="h-40 animate-pulse rounded-xl bg-gray-100 dark:bg-white/5" />
          ))}
      </Panel>

      <Panel title={t("scans")}>
        <div className="overflow-x-auto">
          <table className="w-full text-start text-theme-sm">
            <thead>
              <tr className="text-theme-xs text-gray-500 dark:text-gray-400">
                <th className="pb-2 text-start font-medium">{t("col.status")}</th>
                <th className="pb-2 text-start font-medium">{t("col.commit")}</th>
                <th className="pb-2 text-start font-medium">{t("col.score")}</th>
                <th className="pb-2 text-start font-medium">{t("col.duration")}</th>
                <th className="pb-2 text-start font-medium">{t("col.when")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {scans.data.map((s) => (
                <tr key={s.id} className="align-top">
                  <td className="py-2.5 pe-3">
                    <Badge size="sm" color={STATUS_COLOR[s.status]}>{t(`status.${s.status}`)}</Badge>
                  </td>
                  <td className="py-2.5 pe-3 font-mono text-theme-xs">{s.commitSha ? shortSha(s.commitSha) : "—"}</td>
                  <td className="py-2.5 pe-3 font-semibold text-gray-800 dark:text-white/90">{s.score ?? "—"}</td>
                  <td className="py-2.5 pe-3 text-gray-500 dark:text-gray-400">{duration(s)}</td>
                  <td className="py-2.5 text-gray-500 dark:text-gray-400">
                    {formatRelativeTime(s.finishedAt ?? s.createdAt, locale)}
                    {s.error && <p className="mt-0.5 max-w-xl text-theme-xs break-words text-error-600 dark:text-error-400">{s.error}</p>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <BackendReports repositoryId={id} />
    </div>
  );
}
