"use client";

import Label from "@/components/form/Label";
import Input from "@/components/form/input/InputField";
import Badge from "@/components/ui/badge/Badge";
import Button from "@/components/ui/button/Button";
import { Link } from "@/i18n/navigation";
import {
  isActive,
  type Repository,
  RepositoryRequestError,
  type ScanJob,
  type ScanStep,
  useRepositories,
} from "@/hooks/useRepositories";
import { cn } from "@/utils";
import { formatRelativeTime, shortSha } from "@/utils/audit/format";
import type { RiskLevel } from "@/utils/audit/types";
import { useLocale, useTranslations } from "next-intl";
import React, { useEffect, useState } from "react";

const RISK_COLORS = {
  critical: "error",
  high: "warning",
  moderate: "info",
  low: "success",
  unknown: "light",
} as const satisfies Record<RiskLevel, "error" | "warning" | "info" | "success" | "light">;

const STATUS_COLORS = {
  queued: "light",
  running: "info",
  succeeded: "success",
  failed: "error",
} as const;

function asRisk(value: string): RiskLevel {
  return value in RISK_COLORS ? (value as RiskLevel) : "unknown";
}

/** Only plain https links are rendered as links. */
function safeHttpsUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" ? `${parsed.origin}${parsed.pathname}` : null;
  } catch {
    return null;
  }
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof RepositoryRequestError && error.message ? error.message : fallback;
}

function ConnectRepositoryForm({
  onConnect,
}: {
  onConnect: (input: { url: string; branch: string }) => Promise<void>;
}) {
  const t = useTranslations("security.repositories.connect");
  const [url, setUrl] = useState("");
  const [branch, setBranch] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!url.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await onConnect({ url: url.trim(), branch });
      setUrl("");
      setBranch("");
    } catch (err) {
      setError(errorMessage(err, t("failed")));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={submit}
      className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/3"
    >
      <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">{t("title")}</h3>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{t("subtitle")}</p>

      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-[3fr_1fr]">
        <div>
          <Label htmlFor="repo-url">{t("url")}</Label>
          <Input
            id="repo-url"
            type="url"
            required
            placeholder="https://github.com/org/repo"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            disabled={submitting}
          />
        </div>
        <div>
          <Label htmlFor="repo-branch">{t("branch")}</Label>
          <Input
            id="repo-branch"
            placeholder={t("branchPlaceholder")}
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            disabled={submitting}
          />
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-4 text-sm text-error-600 dark:text-error-400">
          {error}
        </p>
      )}

      <div className="mt-5 flex items-center gap-3">
        <Button type="submit" size="sm" disabled={submitting || !url.trim()}>
          {submitting ? t("checking") : t("submit")}
        </Button>
        <p className="text-xs text-gray-400">{t("privateNote")}</p>
      </div>
    </form>
  );
}

/** Live elapsed time of a running scan. */
function Elapsed({ since }: { since: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.floor((now - Date.parse(since)) / 1000));
  return (
    <span className="font-mono tabular-nums">
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
    </span>
  );
}

const STEP_TONE: Record<string, string> = {
  running: "bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300",
  ok: "bg-success-50 text-success-700 dark:bg-success-500/10 dark:text-success-300",
  failed: "bg-error-50 text-error-700 dark:bg-error-500/10 dark:text-error-300",
  error: "bg-error-50 text-error-700 dark:bg-error-500/10 dark:text-error-300",
  partial: "bg-warning-50 text-warning-700 dark:bg-warning-500/10 dark:text-warning-300",
  timeout: "bg-warning-50 text-warning-700 dark:bg-warning-500/10 dark:text-warning-300",
  skipped: "bg-gray-100 text-gray-500 dark:bg-white/5 dark:text-gray-400",
  queued: "bg-gray-100 text-gray-500 dark:bg-white/5 dark:text-gray-400",
};

/** Pipeline steps reported by the backend while an async audit runs. */
function StepChips({ steps }: { steps: ScanStep[] }) {
  const t = useTranslations("security.pipeline.steps");
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {steps.map((step) => (
        <span
          key={step.name}
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
            STEP_TONE[step.status] ?? STEP_TONE.queued,
          )}
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full bg-current",
              step.status === "running" && "animate-pulse",
            )}
          />
          {t.has(step.name) ? t(step.name) : step.name}
        </span>
      ))}
    </div>
  );
}

function JobStatus({ job }: { job: ScanJob }) {
  const t = useTranslations("security.repositories.job");
  const locale = useLocale();
  const when = formatRelativeTime(job.finishedAt ?? job.startedAt ?? job.createdAt, locale);

  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
        <Badge size="sm" color={STATUS_COLORS[job.status]}>
          {t(job.status)}
        </Badge>
        {job.commitSha && <span className="font-mono">{shortSha(job.commitSha)}</span>}
        {isActive(job) ? (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-500" />
            <Elapsed since={job.startedAt ?? job.createdAt} />
          </span>
        ) : (
          when && <span>{when}</span>
        )}
      </div>
      {job.progress && job.progress.length > 0 && <StepChips steps={job.progress} />}
      {job.status === "failed" && job.error && (
        <p className="text-xs break-words text-error-600 dark:text-error-400">
          {job.error}
          {/docker/i.test(job.error) && <> — {t("dockerHint")}</>}
        </p>
      )}
    </div>
  );
}

function RepositoryCard({
  repository,
  onScan,
  onDisconnect,
}: {
  repository: Repository;
  onScan: (id: string) => Promise<void>;
  onDisconnect: (id: string) => Promise<void>;
}) {
  const t = useTranslations("security.repositories");
  const tRisk = useTranslations("security.risk");
  const locale = useLocale();
  const [pending, setPending] = useState<"scan" | "disconnect" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const link = safeHttpsUrl(repository.url);
  const report = repository.latestReport;
  const job = repository.latestJob;
  const scanning = isActive(job);

  const run = async (action: "scan" | "disconnect") => {
    if (action === "disconnect" && !window.confirm(t("confirmDisconnect", { name: repository.name }))) {
      return;
    }
    setPending(action);
    setError(null);
    try {
      await (action === "scan" ? onScan(repository.id) : onDisconnect(repository.id));
    } catch (err) {
      setError(errorMessage(err, t("actionFailed")));
    } finally {
      setPending(null);
    }
  };

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="truncate font-semibold text-gray-800 dark:text-white">
            {link ? (
              <a href={link} target="_blank" rel="noopener noreferrer" className="hover:text-brand-500">
                {repository.name}
              </a>
            ) : (
              repository.name
            )}
          </h4>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
            {t("branch", { branch: repository.branch })}

          </p>
        </div>
        {report && (
          <Badge color={RISK_COLORS[asRisk(report.riskLevel)]}>{tRisk(asRisk(report.riskLevel))}</Badge>
        )}
      </div>

      <div className="rounded-xl bg-gray-50 px-4 py-3 text-sm dark:bg-white/3">
        {report ? (
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-gray-600 dark:text-gray-300">
            <span>
              <span className="text-xl font-semibold text-gray-800 dark:text-white/90">{report.score}</span>
              /100
            </span>
            <span>{t("findings", { count: report.totalFindings })}</span>
            <span className="font-mono text-xs">{shortSha(report.commitSha)}</span>
            {formatRelativeTime(report.createdAt, locale) && (
              <span className="text-xs text-gray-500">
                {t("lastScan", { time: formatRelativeTime(report.createdAt, locale) ?? "" })}
              </span>
            )}
          </div>
        ) : (
          <p className="text-gray-500 dark:text-gray-400">{t("noReport")}</p>
        )}
      </div>

      {job && <JobStatus job={job} />}
      {error && (
        <p role="alert" className="text-xs text-error-600 dark:text-error-400">
          {error}
        </p>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-gray-100 pt-4 dark:border-gray-800">
        <Button size="sm" onClick={() => void run("scan")} disabled={scanning || pending !== null}>
          {scanning ? t("scanning") : pending === "scan" ? t("starting") : t("scan")}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => void run("disconnect")}
          disabled={scanning || pending !== null}
        >
          {t("disconnect")}
        </Button>
        <Link
          href={`/security/repositories/${repository.id}`}
          className="ms-auto text-theme-sm font-medium text-brand-500 hover:text-brand-600 dark:text-brand-400"
        >
          {t("history")}
        </Link>
      </div>
    </div>
  );
}

type EngineIssue = { id: string; status: string };
type PlatformStatus = {
  backend: "up" | "down";
  credentials: boolean;
  engines: { status: string; issues: EngineIssue[] } | null;
};

function IntegrationStatus() {
  const t = useTranslations("security.repositories.status");
  const [status, setStatus] = useState<PlatformStatus | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/status", { signal: controller.signal, cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((body: Record<string, unknown> | null) => {
        if (!body || (body.backend !== "up" && body.backend !== "down")) return;
        const engines = body.engines as { status?: unknown; issues?: unknown } | null;
        setStatus({
          backend: body.backend,
          credentials: body.credentials === true,
          engines:
            engines && typeof engines === "object"
              ? {
                  status: typeof engines.status === "string" ? engines.status : "unknown",
                  issues: Array.isArray(engines.issues)
                    ? (engines.issues as EngineIssue[]).filter(
                        (issue) => typeof issue?.id === "string",
                      )
                    : [],
                }
              : null,
        });
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  if (!status) return null;
  const degraded = status.engines?.status === "degraded";
  if (status.backend === "up" && status.credentials && !degraded) return null;

  return (
    <div role="status" className="rounded-2xl border border-warning-200 bg-warning-50 px-5 py-4 text-sm text-warning-800 dark:border-warning-500/30 dark:bg-warning-500/10 dark:text-warning-300">
      {status.backend === "down" && <p>{t("backendDown")}</p>}
      {!status.credentials && <p>{t("noSecret")}</p>}
      {degraded && (
        <p>
          {t("degraded")}{" "}
          <span className="font-medium">
            {status.engines!.issues
              .map((issue) => (t.has(`engines.${issue.id}`) ? t(`engines.${issue.id}`) : issue.id))
              .join(", ")}
          </span>
        </p>
      )}
    </div>
  );
}

export function RepositoriesList() {
  const t = useTranslations("security.repositories");
  const tState = useTranslations("security.state");
  const { state, reload, connect, scan, disconnect } = useRepositories();

  return (
    <div className="space-y-6">
      <IntegrationStatus />
      <ConnectRepositoryForm onConnect={connect} />

      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">{t("title")}</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">{t("subtitle")}</p>
        </div>
        <Button size="sm" variant="outline" onClick={() => void reload()}>
          {tState("refresh")}
        </Button>
      </div>

      {state.status === "loading" && (
        <p className="text-sm text-gray-500 dark:text-gray-400">{t("loading")}</p>
      )}
      {state.status === "error" && (
        <div className="rounded-2xl border border-error-200 bg-error-50 px-5 py-4 text-sm text-error-700 dark:border-error-500/30 dark:bg-error-500/10 dark:text-error-400">
          {t("loadFailed")}
        </div>
      )}
      {state.status === "ready" && state.repositories.length === 0 && (
        <div className="rounded-2xl border border-dashed border-gray-300 px-5 py-10 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
          {t("empty")}
        </div>
      )}
      {state.status === "ready" && state.repositories.length > 0 && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {state.repositories.map((repository) => (
            <RepositoryCard
              key={repository.id}
              repository={repository}
              onScan={scan}
              onDisconnect={disconnect}
            />
          ))}
        </div>
      )}
    </div>
  );
}
