"use client";

import Badge from "@/components/ui/badge/Badge";
import { Link } from "@/i18n/navigation";
import { buildActivity, type ActivityStatus } from "@/utils/audit/activity";
import { formatRelativeTime } from "@/utils/audit/format";
import type { AuditReport } from "@/utils/audit/types";
import { useLocale, useTranslations } from "next-intl";
import React from "react";
import SeverityBadge from "./SeverityBadge";

const STATUS_COLORS = {
  new: "error",
  resolved: "success",
  open: "light",
} as const satisfies Record<ActivityStatus, "error" | "success" | "light">;

export function ThreatActivityFeed({ report }: { report: AuditReport }) {
  const t = useTranslations("security.activity");
  const locale = useLocale();

  const items = buildActivity(report);
  const detectedAt = formatRelativeTime(report.createdAt, locale);

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/3 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
            {t("title")}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {report.evolution ? t("subtitleCompared") : t("subtitleOpen")}
            {detectedAt && ` · ${t("detected", { time: detectedAt })}`}
          </p>
        </div>
        <Link
          href="/security/vulnerabilities"
          className="shrink-0 text-xs font-medium text-brand-500 hover:text-brand-600 dark:text-brand-400"
        >
          {t("viewAll")}
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="py-10 text-center text-sm text-gray-500 dark:text-gray-400">
          {t("empty")}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-start text-xs font-semibold text-gray-500 dark:border-gray-800 dark:text-gray-400">
                <th className="pb-3 pe-4 text-start">{t("columns.cwe")}</th>
                <th className="pb-3 pe-4 text-start">{t("columns.threat")}</th>
                <th className="pb-3 pe-4 text-start">{t("columns.location")}</th>
                <th className="pb-3 pe-4 text-start">{t("columns.severity")}</th>
                <th className="pb-3 text-end">{t("columns.status")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {items.map((item) => (
                <tr
                  key={item.id}
                  className="hover:bg-gray-50/50 dark:hover:bg-white/1"
                >
                  <td className="py-3.5 pe-4 font-medium whitespace-nowrap text-gray-800 dark:text-white/90">
                    {item.cwe}
                  </td>
                  <td className="py-3.5 pe-4 text-gray-700 dark:text-gray-300">
                    <div className="font-medium">
                      {item.category ?? t("uncategorized")}
                    </div>
                    {item.mitreId && (
                      <div className="text-theme-xs text-gray-400 dark:text-gray-500">
                        MITRE {item.mitreId}
                      </div>
                    )}
                  </td>
                  <td className="max-w-56 truncate py-3.5 pe-4 font-mono text-xs text-gray-500 dark:text-gray-400">
                    <span title={item.location}>{item.location}</span>
                  </td>
                  <td className="py-3.5 pe-4">
                    <SeverityBadge severity={item.severity} size="sm" />
                  </td>
                  <td className="py-3.5 text-end">
                    <Badge
                      variant="light"
                      size="sm"
                      color={STATUS_COLORS[item.status]}
                    >
                      {t(`status.${item.status}`)}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
