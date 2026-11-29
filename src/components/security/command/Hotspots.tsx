"use client";

import { Link } from "@/i18n/navigation";
import { buildHotspots } from "@/utils/audit/insights";
import type { AuditReport } from "@/utils/audit/types";
import { cn } from "@/utils";
import { useTranslations } from "next-intl";
import React from "react";
import Panel, { SEVERITY_TONE } from "./Panel";

/** Files that concentrate the most severity-weighted findings: where to start. */
export default function Hotspots({ report }: { report: AuditReport }) {
  const t = useTranslations("security.command.hotspots");
  const hotspots = buildHotspots(report);
  const max = Math.max(1, ...hotspots.map((h) => h.weight));

  return (
    <Panel title={t("title")} subtitle={t("subtitle")}>
      {hotspots.length === 0 ? (
        <p className="py-6 text-center text-theme-sm text-gray-500 dark:text-gray-400">{t("none")}</p>
      ) : (
        <ul className="space-y-2.5">
          {hotspots.map((spot) => (
            <li key={spot.file}>
              <Link
                href={`/security/vulnerabilities?q=${encodeURIComponent(spot.file)}`}
                className="group block rounded-lg px-1 py-0.5 transition hover:bg-gray-50 dark:hover:bg-white/3"
              >
                <div className="flex items-center justify-between gap-3 text-theme-xs">
                  <span className="min-w-0 truncate font-mono text-gray-700 group-hover:text-brand-500 dark:text-gray-300" title={spot.file}>
                    {spot.file}
                  </span>
                  <span className="shrink-0 font-semibold text-gray-800 dark:text-white/90">{spot.count}</span>
                </div>
                <div className="mt-1 h-1.5 w-full rounded-full bg-gray-100 dark:bg-gray-800">
                  <div
                    className={cn("h-full rounded-full transition-all duration-700", SEVERITY_TONE[spot.worst].solid)}
                    style={{ width: `${(spot.weight / max) * 100}%` }}
                  />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
