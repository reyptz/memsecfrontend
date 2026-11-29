"use client";

import { Link } from "@/i18n/navigation";
import { buildOwaspGrid } from "@/utils/audit/insights";
import type { AuditReport } from "@/utils/audit/types";
import { cn } from "@/utils";
import { useTranslations } from "next-intl";
import React from "react";
import Panel, { SEVERITY_TONE } from "./Panel";

/** OWASP Top 10:2021 heat grid: each category with its count and worst severity. */
export default function OwaspGrid({ report }: { report: AuditReport }) {
  const t = useTranslations("security.command.owasp");
  const { cells, other } = buildOwaspGrid(report);
  const hit = cells.filter((cell) => cell.count > 0).length;

  return (
    <Panel title={t("title")} subtitle={t("subtitle", { hit })}>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {cells.map((cell) => {
          const tone = cell.worst ? SEVERITY_TONE[cell.worst] : null;
          const content = (
            <>
              <div className="flex items-center justify-between">
                <span className="font-mono text-theme-xs font-bold">{cell.id}</span>
                <span className={cn("text-title-sm leading-none font-bold", !tone && "text-gray-300 dark:text-gray-700")}>
                  {cell.count}
                </span>
              </div>
              <span className="mt-1 line-clamp-2 text-[11px] leading-tight opacity-80">{t(`categories.${cell.id}`)}</span>
            </>
          );
          const base = "flex min-h-20 flex-col justify-between rounded-xl p-2.5 ring-1 transition";
          return tone ? (
            <Link
              key={cell.id}
              href={`/security/vulnerabilities?q=${cell.id}`}
              className={cn(base, tone.soft, tone.ring, "hover:-translate-y-0.5 hover:shadow-theme-md")}
            >
              {content}
            </Link>
          ) : (
            <div key={cell.id} className={cn(base, "bg-gray-50 text-gray-400 ring-gray-200 dark:bg-white/2 dark:ring-gray-800")}>
              {content}
            </div>
          );
        })}
      </div>
      {other > 0 && <p className="mt-3 text-theme-xs text-gray-500 dark:text-gray-400">{t("other", { count: other })}</p>}
    </Panel>
  );
}
