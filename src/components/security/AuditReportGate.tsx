"use client";

import Button from "@/components/ui/button/Button";
import { ErrorIcon, ShieldIcon } from "@/icons";
import { useAuditReport, type AuditErrorCode } from "@/hooks/useAuditReport";
import type { AuditReport } from "@/utils/audit/types";
import { useTranslations } from "next-intl";
import React from "react";

export interface AuditReportContext {
  report: AuditReport;
  refresh: () => void;
  refreshing: boolean;
}

const ERROR_MESSAGE_KEYS = {
  unreachable: "errorUnreachable",
  timeout: "errorTimeout",
  backend: "errorBackend",
  invalid: "errorInvalid",
} as const satisfies Record<AuditErrorCode, string>;

function LoadingSkeleton({ label }: { label: string }) {
  const block = "animate-pulse rounded-2xl bg-gray-100 dark:bg-white/5";
  return (
    <div role="status" aria-busy="true" className="space-y-6">
      <span className="sr-only">{label}</span>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 md:gap-6">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className={`${block} h-36`} />
        ))}
      </div>
      <div className={`${block} h-72`} />
    </div>
  );
}

function StateMessage({
  title,
  body,
  tone,
  action,
}: {
  title: string;
  body: string;
  tone: "neutral" | "error";
  action?: React.ReactNode;
}) {
  const Icon = tone === "error" ? ErrorIcon : ShieldIcon;
  const iconStyle =
    tone === "error"
      ? "bg-error-50 text-error-500 dark:bg-error-500/10 dark:text-error-400"
      : "bg-brand-50 text-brand-500 dark:bg-brand-500/10 dark:text-brand-400";

  return (
    <div
      role={tone === "error" ? "alert" : undefined}
      className="flex flex-col items-center rounded-2xl border border-gray-200 bg-white px-6 py-14 text-center dark:border-gray-800 dark:bg-white/3"
    >
      <div
        className={`flex h-12 w-12 items-center justify-center rounded-xl ${iconStyle}`}
      >
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="mt-4 text-lg font-semibold text-gray-800 dark:text-white/90">
        {title}
      </h3>
      <p className="mt-1 max-w-md text-sm text-gray-500 dark:text-gray-400">
        {body}
      </p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

/**
 * Fetches the latest audit report and renders the loading / empty / error
 * states, so that feature components only deal with a ready `AuditReport`.
 */
export default function AuditReportGate({
  children,
}: {
  children: (context: AuditReportContext) => React.ReactNode;
}) {
  const t = useTranslations("security.state");
  const { state, refreshing, refresh } = useAuditReport();

  if (state.status === "loading") {
    return <LoadingSkeleton label={t("loading")} />;
  }

  if (state.status === "empty") {
    return (
      <StateMessage
        tone="neutral"
        title={t("emptyTitle")}
        body={t("emptyBody")}
        action={
          <Button size="sm" variant="outline" onClick={refresh} disabled={refreshing}>
            {refreshing ? t("refreshing") : t("refresh")}
          </Button>
        }
      />
    );
  }

  if (state.status === "error") {
    return (
      <StateMessage
        tone="error"
        title={t("errorTitle")}
        body={t(ERROR_MESSAGE_KEYS[state.code])}
        action={
          <Button size="sm" onClick={refresh} disabled={refreshing}>
            {refreshing ? t("refreshing") : t("retry")}
          </Button>
        }
      />
    );
  }

  return <>{children({ report: state.report, refresh, refreshing })}</>;
}
