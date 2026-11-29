"use client";

import { formatRelativeTime, shortSha } from "@/utils/audit/format";
import { buildAttackChain, buildCoverage, buildHotspots, buildOwaspGrid } from "@/utils/audit/insights";
import type { AuditReport } from "@/utils/audit/types";
import { cn } from "@/utils";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import React from "react";
import AuditReportGate from "../AuditReportGate";
import { SEVERITY_TONE } from "../command/Panel";
import SeverityBadge from "../SeverityBadge";

const MAX_LISTED = 25;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="break-inside-avoid">
      <h2 className="mb-3 border-b border-gray-200 pb-1.5 text-theme-sm font-bold tracking-widest text-gray-500 uppercase dark:border-gray-800 print:border-gray-300 print:text-gray-600">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Report({ report }: { report: AuditReport }) {
  const t = useTranslations("security.report");
  const tRisk = useTranslations("security.risk");
  const tSeverity = useTranslations("security.severity");
  const tOwasp = useTranslations("security.command.owasp.categories");
  const tTactic = useTranslations("security.command.attack.tactics");
  const tSteps = useTranslations("security.pipeline");
  const tLabels = useTranslations("security.drawer.ml.labels");
  const locale = useLocale();

  const date = report.createdAt
    ? new Intl.DateTimeFormat(locale, { dateStyle: "long", timeStyle: "short" }).format(new Date(report.createdAt))
    : "—";
  const owasp = buildOwaspGrid(report);
  const chain = buildAttackChain(report).tactics.filter((tactic) => tactic.count > 0);
  const hotspots = buildHotspots(report, 5);
  const priority = report.vulnerabilities.filter((v) => v.severity === "critical" || v.severity === "high");
  const patches = {
    generated: report.vulnerabilities.filter((v) => v.remediation?.status === "generated").length,
    failed: report.vulnerabilities.filter((v) => v.remediation?.status === "failed").length,
  };
  // Engines that did not complete: the report must say its coverage is partial.
  const degraded = report.steps.filter((step) => step.status !== "ok");
  const stepLabel = (name: string) => (tSteps.has(`steps.${name}`) ? tSteps(`steps.${name}`) : name);

  return (
    <article className="mx-auto max-w-4xl space-y-8 rounded-2xl border border-gray-200 bg-white p-8 text-gray-800 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200 print:max-w-none print:rounded-none print:border-0 print:bg-white print:p-0 print:text-black">
      {/* Cover */}
      <header className="flex flex-wrap items-start justify-between gap-6 border-b border-gray-200 pb-6 dark:border-gray-800 print:border-gray-300">
        <div>
          <Image src="/images/logo/logo.svg" alt="Vigil" width={150} height={40} className="dark:hidden print:block" />
          <Image src="/images/logo/logo-dark.svg" alt="Vigil" width={150} height={40} className="hidden dark:block print:hidden" />
          <h1 className="mt-6 text-title-md font-bold text-gray-900 dark:text-white print:text-black">{t("title")}</h1>
          <p className="mt-1 text-theme-sm text-gray-500">{t("subtitle")}</p>
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-theme-sm">
          <dt className="text-gray-500">{t("repository")}</dt>
          <dd className="font-semibold">{report.repoName}</dd>
          <dt className="text-gray-500">{t("commit")}</dt>
          <dd className="font-mono">{shortSha(report.commitSha)}</dd>
          <dt className="text-gray-500">{t("date")}</dt>
          <dd>{date}</dd>
          <dt className="text-gray-500">{t("schema")}</dt>
          <dd>{report.schemaVersion}</dd>
        </dl>
      </header>

      {/* Executive summary */}
      <Section title={t("summary")}>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-[180px_1fr]">
          <div className="rounded-2xl border border-gray-200 p-4 text-center dark:border-gray-800 print:border-gray-300">
            <p className="text-[56px] leading-none font-bold">{report.score}</p>
            <p className="text-theme-xs text-gray-500">/ 100</p>
            <p className="mt-2 text-theme-sm font-semibold">{tRisk(report.riskLevel)}</p>
          </div>
          <div className="space-y-3 text-theme-sm leading-relaxed">
            <p>
              {t("summaryText", {
                total: report.totalFindings,
                critical: report.counts.critical,
                high: report.counts.high,
                repo: report.repoName,
                risk: tRisk(report.riskLevel).toLowerCase(),
              })}
            </p>
            {buildCoverage(report).meaningless && (
              <p className="font-semibold text-warning-700 dark:text-warning-400 print:text-black">{t("notMeaningful")}</p>
            )}
            {report.evolution && (
              <p>
                {t("evolutionText", {
                  previous: report.evolution.previousScore,
                  current: report.evolution.currentScore,
                  fixed: report.evolution.eliminated.length,
                  introduced: report.evolution.introduced.length,
                })}
              </p>
            )}
            <table className="w-full text-theme-sm">
              <tbody>
                <tr>
                  {(["critical", "high", "medium", "low", "info"] as const).map((s) => (
                    <td key={s} className="pe-3">
                      <span className={cn("me-1.5 inline-block h-2 w-2 rounded-full", SEVERITY_TONE[s].solid)} />
                      {tSeverity(s)} <strong>{report.counts[s]}</strong>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        {degraded.length > 0 && (
          <div className="mt-4 rounded-xl border border-warning-300 bg-warning-50 p-4 text-theme-sm text-warning-800 dark:border-warning-500/30 dark:bg-warning-500/10 dark:text-warning-300 print:border-gray-400 print:bg-white print:text-black">
            <p className="font-semibold">{t("coverageTitle")}</p>
            <ul className="mt-1 list-disc ps-5">
              {degraded.map((step) => (
                <li key={step.name}>
                  {stepLabel(step.name)} — {tSteps(`status.${step.status}`)}
                  {step.error ? ` (${step.error})` : ""}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Section>

      {/* Standards */}
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 print:grid-cols-2">
        <Section title={t("owasp")}>
          <table className="w-full text-theme-sm">
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 print:divide-gray-200">
              {owasp.cells.map((cell) => (
                <tr key={cell.id} className={cell.count === 0 ? "text-gray-400" : ""}>
                  <td className="py-1 pe-2 font-mono text-theme-xs">{cell.id}</td>
                  <td className="py-1 pe-2">{tOwasp(cell.id)}</td>
                  <td className="py-1 text-end font-semibold">{cell.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {owasp.other > 0 && <p className="mt-2 text-theme-xs text-gray-500">{t("owaspOther", { count: owasp.other })}</p>}
        </Section>
        <Section title={t("attack")}>
          {chain.length === 0 ? (
            <p className="text-theme-sm text-gray-500">{t("attackNone")}</p>
          ) : (
            <ul className="space-y-2 text-theme-sm">
              {chain.map((tactic) => (
                <li key={tactic.key}>
                  <span className="font-semibold">{tTactic(tactic.key)}</span>{" "}
                  <span className="text-gray-500">({tactic.id})</span>
                  <div className="mt-0.5 font-mono text-theme-xs text-gray-600 dark:text-gray-400">
                    {tactic.techniques.map((tech) => `${tech.id}${tech.name ? ` ${tech.name}` : ""} ×${tech.count}`).join(" · ")}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {hotspots.length > 0 && (
            <>
              <h3 className="mt-5 mb-1.5 text-theme-xs font-semibold text-gray-500 uppercase">{t("hotspots")}</h3>
              <ul className="space-y-1 font-mono text-theme-xs">
                {hotspots.map((h) => (
                  <li key={h.file} className="flex justify-between gap-3">
                    <span className="truncate">{h.file}</span>
                    <span className="font-semibold">{h.count}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Section>
      </div>

      {/* Priority findings */}
      <Section title={t("priority", { count: priority.length })}>
        {priority.length === 0 ? (
          <p className="text-theme-sm text-gray-500">{t("priorityNone")}</p>
        ) : (
          <table className="w-full text-theme-xs">
            <thead>
              <tr className="text-start text-gray-500">
                <th className="pb-1.5 text-start font-medium">{t("col.severity")}</th>
                <th className="pb-1.5 text-start font-medium">{t("col.cwe")}</th>
                <th className="pb-1.5 text-start font-medium">{t("col.location")}</th>
                <th className="pb-1.5 text-start font-medium">{t("col.engine")}</th>
                <th className="pb-1.5 text-start font-medium">{t("col.ml")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 print:divide-gray-200">
              {priority.slice(0, MAX_LISTED).map((v) => (
                <tr key={v.id} className="break-inside-avoid align-top">
                  <td className="py-1.5 pe-2"><SeverityBadge severity={v.severity} size="sm" /></td>
                  <td className="py-1.5 pe-2">
                    <span className="font-semibold">{v.cwe}</span>
                    {v.owaspId && <span className="text-gray-500"> · {v.owaspId}</span>}
                    {v.title && v.title !== v.cwe && <div className="text-gray-500">{v.title}</div>}
                  </td>
                  <td className="py-1.5 pe-2 font-mono break-all">{v.line ? `${v.file}:${v.line}` : v.file}</td>
                  <td className="py-1.5 pe-2">{v.tool ?? "—"}</td>
                  <td className="py-1.5">
                    {v.ml?.probability != null ? `${Math.round(v.ml.probability * 100)}%` : "—"}
                    {v.ml?.label && <div className="text-gray-500">{tLabels.has(v.ml.label) ? tLabels(v.ml.label) : v.ml.label}</div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {priority.length > MAX_LISTED && <p className="mt-2 text-theme-xs text-gray-500">{t("more", { count: priority.length - MAX_LISTED })}</p>}
        <p className="mt-3 text-theme-xs text-gray-500">{t("patches", patches)}</p>
      </Section>

      {/* Methodology */}
      <Section title={t("methodology")}>
        <p className="text-theme-xs leading-relaxed text-gray-600 dark:text-gray-400">{t("methodologyText")}</p>
        <div className="mt-3 flex flex-wrap gap-1.5 font-mono text-[10px] text-gray-500">
          {Object.entries(report.engineVersions).map(([engine, version]) => (
            <span key={engine} className="rounded border border-gray-200 px-1.5 py-0.5 dark:border-gray-700 print:border-gray-300">
              {engine} {version}
            </span>
          ))}
          {report.mlModel && (
            <span className="rounded border border-gray-200 px-1.5 py-0.5 dark:border-gray-700 print:border-gray-300">
              {report.mlModel.name} v{report.mlModel.version}
            </span>
          )}
        </div>
        <p className="mt-4 text-[10px] text-gray-400">
          {t("generated", { time: formatRelativeTime(report.createdAt, locale) ?? date })}
        </p>
      </Section>
    </article>
  );
}

export default function ExecutiveReport() {
  const t = useTranslations("security.report");
  return (
    <AuditReportGate>
      {({ report }) => (
        <div className="space-y-4">
          <div className="flex justify-end print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-lg bg-brand-500 px-4 py-2 text-theme-sm font-medium text-white shadow-theme-xs hover:bg-brand-600"
            >
              {t("print")}
            </button>
          </div>
          <Report report={report} />
        </div>
      )}
    </AuditReportGate>
  );
}
