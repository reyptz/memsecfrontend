"use client";

import type { Evolution, FlawRef } from "@/utils/audit/types";
import { useTranslations } from "next-intl";
import React from "react";
import SeverityBadge from "./SeverityBadge";

function FlawList({
  title,
  flaws,
  emptyLabel,
}: {
  title: string;
  flaws: FlawRef[];
  emptyLabel: string;
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/3">
      <h4 className="mb-3 text-sm font-semibold text-gray-800 dark:text-white/90">
        {title} ({flaws.length})
      </h4>
      {flaws.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">{emptyLabel}</p>
      ) : (
        <ul className="max-h-64 space-y-2 overflow-y-auto">
          {flaws.map((flaw) => (
            <li
              key={`${flaw.cwe}|${flaw.file}|${flaw.line}`}
              className="flex items-center justify-between gap-3 text-sm"
            >
              <span className="min-w-0">
                <span className="font-medium text-gray-800 dark:text-white/90">
                  {flaw.cwe}
                </span>
                <span
                  className="block truncate font-mono text-xs text-gray-500 dark:text-gray-400"
                  title={`${flaw.file}:${flaw.line}`}
                >
                  {flaw.line ? `${flaw.file}:${flaw.line}` : flaw.file}
                </span>
              </span>
              <SeverityBadge severity={flaw.severity} size="sm" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Report-level before/after: score banner and the flaws that changed. */
export function EvolutionPanel({ evolution }: { evolution: Evolution }) {
  const t = useTranslations("security.diff");
  const improved = evolution.delta >= 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/3">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
            {t("previousScore")}
          </span>
          <h4 className="mt-1 text-2xl font-bold text-gray-800 dark:text-white/90">
            {evolution.previousScore} / 100
          </h4>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/3">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
            {t("latestScore")}
          </span>
          <h4 className="mt-1 text-2xl font-bold text-gray-800 dark:text-white/90">
            {evolution.currentScore} / 100
          </h4>
        </div>

        <div
          className={
            improved
              ? "rounded-2xl border border-success-200 bg-success-50/50 p-4 dark:border-success-500/20 dark:bg-success-500/5"
              : "rounded-2xl border border-error-200 bg-error-50/50 p-4 dark:border-error-500/20 dark:bg-error-500/5"
          }
        >
          <span
            className={
              improved
                ? "text-xs font-medium text-success-600 dark:text-success-400"
                : "text-xs font-medium text-error-600 dark:text-error-400"
            }
          >
            {t("delta")}
          </span>
          <h4
            className={
              improved
                ? "mt-1 text-2xl font-bold text-success-700 dark:text-success-400"
                : "mt-1 text-2xl font-bold text-error-700 dark:text-error-400"
            }
          >
            {t("points", {
              delta: `${evolution.delta > 0 ? "+" : ""}${evolution.delta}`,
            })}
          </h4>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <FlawList
          title={t("eliminated")}
          flaws={evolution.eliminated}
          emptyLabel={t("noneEliminated")}
        />
        <FlawList
          title={t("introduced")}
          flaws={evolution.introduced}
          emptyLabel={t("noneIntroduced")}
        />
      </div>
    </div>
  );
}
