"use client";

import { Link } from "@/i18n/navigation";
import { buildAttackChain } from "@/utils/audit/insights";
import type { AuditReport } from "@/utils/audit/types";
import { cn } from "@/utils";
import { useTranslations } from "next-intl";
import React from "react";
import Panel, { SEVERITY_TONE } from "./Panel";

/**
 * The 14 ATT&CK Enterprise tactics in kill-chain order. Tactics reached by at
 * least one finding light up with their techniques; a click opens the matching
 * vulnerabilities.
 */
export default function AttackChain({ report }: { report: AuditReport }) {
  const t = useTranslations("security.command.attack");
  const { tactics, unmapped } = buildAttackChain(report);
  const reached = tactics.filter((tactic) => tactic.count > 0).length;

  return (
    <Panel title={t("title")} subtitle={t("subtitle", { reached, total: tactics.length })}>
      <div className="no-scrollbar -mx-1 overflow-x-auto px-1 pb-1">
        <ol lang="en" className="grid min-w-[1120px] grid-cols-14 gap-1.5">
          {tactics.map((tactic, index) => {
            const active = tactic.count > 0;
            return (
              <li key={tactic.key} className="flex min-w-0 flex-col gap-1.5">
                <div
                  className={cn(
                    "relative flex h-20 flex-col justify-between rounded-lg border px-2 py-1.5",
                    active
                      ? "border-error-500/40 bg-error-500/10 dark:bg-error-500/15"
                      : "border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-white/2",
                  )}
                  title={tactic.id}
                >
                  <span className="font-mono text-[10px] text-gray-400">{String(index + 1).padStart(2, "0")}</span>
                  <span
                    className={cn(
                      "line-clamp-3 text-[10px] leading-tight font-semibold hyphens-auto",
                      active ? "text-error-700 dark:text-error-300" : "text-gray-500 dark:text-gray-500",
                    )}
                  >
                    {t(`tactics.${tactic.key}`)}
                  </span>
                  {active && (
                    <span className="absolute end-1.5 top-1.5 rounded bg-error-500 px-1 font-mono text-[10px] font-bold text-white">
                      {tactic.count}
                    </span>
                  )}
                </div>
                {tactic.techniques.map((technique) => (
                  <Link
                    key={technique.id}
                    href={`/security/vulnerabilities?q=${encodeURIComponent(technique.id)}`}
                    className={cn(
                      "group rounded-md px-1.5 py-1 ring-1 transition hover:-translate-y-0.5 hover:shadow-theme-md",
                      SEVERITY_TONE[technique.worst].soft,
                      SEVERITY_TONE[technique.worst].ring,
                    )}
                    title={technique.name ?? technique.id}
                  >
                    <span className="block font-mono text-[10px] font-bold">{technique.id}</span>
                    <span className="line-clamp-2 text-[10px] leading-tight opacity-80">{technique.name ?? ""}</span>
                    <span className="mt-0.5 block text-[10px] font-semibold">×{technique.count}</span>
                  </Link>
                ))}
              </li>
            );
          })}
        </ol>
      </div>
      {unmapped.length > 0 && (
        <p className="mt-3 text-theme-xs text-gray-500 dark:text-gray-400">
          {t("unmapped", { list: unmapped.map((u) => `${u.id} ×${u.count}`).join(", ") })}
        </p>
      )}
      {reached === 0 && <p className="mt-3 text-theme-xs text-gray-500 dark:text-gray-400">{t("none")}</p>}
    </Panel>
  );
}
