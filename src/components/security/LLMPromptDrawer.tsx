"use client";

import Badge from "@/components/ui/badge/Badge";
import { CloseIcon, CopyIcon, ShieldIcon } from "@/icons";
import type { Vulnerability } from "@/utils/audit/types";
import { useTranslations } from "next-intl";
import React, { useEffect, useState } from "react";
import { vulnerabilityToMarkdown } from "@/utils/audit/markdown";
import DiffLines from "./DiffLines";
import SeverityBadge from "./SeverityBadge";
import TriageControls from "./TriageControls";

type LLMPromptDrawerProps = {
  vulnerability: Vulnerability | null;
  isOpen: boolean;
  onClose: () => void;
  /** Previous / next finding of the current list (← / → keys). */
  onPrev?: () => void;
  onNext?: () => void;
  position?: { index: number; total: number };
  /** Used for the Markdown export. */
  repo?: { name: string; commitSha: string };
};

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <span className="text-xs text-gray-400">{label}</span>
      <div className="font-semibold break-words text-gray-800 dark:text-white/90">
        {children}
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h4 className="mb-2 font-semibold text-gray-800 dark:text-white">{title}</h4>
      {children}
    </div>
  );
}

export function LLMPromptDrawer({
  vulnerability,
  isOpen,
  onClose,
  onPrev,
  onNext,
  position,
  repo,
}: LLMPromptDrawerProps) {
  const t = useTranslations("security.drawer");
  const [copied, setCopied] = useState(false);
  const [copiedMd, setCopiedMd] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft" || event.key === "k") onPrev?.();
      if (event.key === "ArrowRight" || event.key === "j") onNext?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose, onPrev, onNext]);

  useEffect(() => {
    if (!copiedMd) return;
    const timer = window.setTimeout(() => setCopiedMd(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copiedMd]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  if (!isOpen || !vulnerability) return null;

  const remediation = vulnerability.remediation;
  const patch = remediation?.status === "generated" ? remediation.patch : "";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(patch);
      setCopied(true);
    } catch {
      // Clipboard unavailable (insecure context, permission denied): ignore.
    }
  };

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(
        vulnerabilityToMarkdown(vulnerability, repo ?? { name: "", commitSha: "" }),
      );
      setCopiedMd(true);
    } catch {
      // Clipboard unavailable: ignore.
    }
  };

  const location = vulnerability.line
    ? `${vulnerability.file}:${vulnerability.line}`
    : vulnerability.file;

  return (
    <div
      className="fixed inset-0 z-999 flex justify-end bg-black/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="vulnerability-drawer-title"
        onClick={(event) => event.stopPropagation()}
        className="flex h-full w-full max-w-2xl flex-col justify-between overflow-y-auto bg-white p-6 shadow-xl dark:bg-gray-900"
      >
        <div>
          {/* Header */}
          <div className="flex items-center justify-between border-b border-gray-100 pb-4 dark:border-gray-800">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-error-50 text-error-500 dark:bg-error-500/10 dark:text-error-400">
                <ShieldIcon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <SeverityBadge severity={vulnerability.severity} size="sm" />
                <h3
                  id="vulnerability-drawer-title"
                  className="mt-1 text-lg font-bold break-words text-gray-800 dark:text-white"
                >
                  {vulnerability.cwe}
                  {vulnerability.owaspName && ` — ${vulnerability.owaspName}`}
                </h3>
                {vulnerability.title && vulnerability.title !== vulnerability.cwe && (
                  <p className="mt-0.5 font-mono text-xs break-all text-gray-500 dark:text-gray-400">
                    {vulnerability.title}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t("close")}
              className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800 dark:hover:text-gray-200"
            >
              <CloseIcon className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-6 space-y-5 text-sm">
            {/* Facts */}
            <div className="grid grid-cols-2 gap-4 rounded-xl bg-gray-50 p-4 dark:bg-white/3">
              <Field label={t("cwe")}>{vulnerability.cwe}</Field>
              <Field label={t("owasp")}>
                {vulnerability.owaspId
                  ? `${vulnerability.owaspId}${vulnerability.owaspName ? ` — ${vulnerability.owaspName}` : ""}`
                  : t("unknown")}
              </Field>
              <Field label={t("mitre")}>
                {vulnerability.mitreId
                  ? `${vulnerability.mitreId}${vulnerability.mitreName ? ` — ${vulnerability.mitreName}` : ""}`
                  : t("unknown")}
                {vulnerability.mitreTactic && (
                  <div className="text-xs font-normal text-gray-500 dark:text-gray-400">
                    {t("tactic", { tactic: vulnerability.mitreTactic })}
                  </div>
                )}
              </Field>
              <Field label={t("target")}>
                <span className="font-mono text-xs text-brand-500">{location}</span>
              </Field>
              <Field label={t("aiPatch")}>
                <Badge
                  variant="light"
                  size="sm"
                  color={
                    remediation?.status === "generated"
                      ? "success"
                      : remediation?.status === "failed"
                        ? "error"
                        : "light"
                  }
                >
                  {t(`patchStatus.${remediation?.status ?? "none"}`)}
                </Badge>
              </Field>
              {vulnerability.source && (
                <Field label={t("engine")}>
                  {t(`source.${vulnerability.source}`)}
                  {vulnerability.tool && (
                    <div className="text-xs font-normal text-gray-500 dark:text-gray-400">
                      {vulnerability.tool}
                      {vulnerability.toolVersion && ` ${vulnerability.toolVersion}`}
                      {vulnerability.scanPhase && ` · ${t(`phase.${vulnerability.scanPhase}`)}`}
                    </div>
                  )}
                </Field>
              )}
              {vulnerability.confidence !== null && (
                <Field label={t("confidence")}>{Math.round(vulnerability.confidence * 100)}%</Field>
              )}
              {vulnerability.detectionStatus && (
                <Field label={t("detection")}>
                  {vulnerability.detectionStatus}
                  {vulnerability.dynamicallyVerified && (
                    <div className="mt-1">
                      <Badge variant="light" size="sm" color="error">
                        {t("verified")}
                      </Badge>
                    </div>
                  )}
                </Field>
              )}
            </div>

            <TriageControls key={vulnerability.id} findingId={vulnerability.id} />

            {vulnerability.message && (
              <Section title={t("finding")}>
                <p className="leading-relaxed whitespace-pre-wrap text-gray-600 dark:text-gray-400">
                  {vulnerability.message}
                </p>
              </Section>
            )}

            {vulnerability.ml && (
              <Section title={t("ml.title")}>
                <div className="space-y-3 rounded-xl bg-gray-50 p-4 dark:bg-white/3">
                  <div className="flex flex-wrap items-center gap-2">
                    {vulnerability.ml.probability !== null && (
                      <span className="font-semibold text-gray-800 dark:text-white/90">
                        {t("ml.probability", { value: Math.round(vulnerability.ml.probability * 100) })}
                      </span>
                    )}
                    {vulnerability.ml.label && (
                      <Badge variant="light" size="sm" color="info">
                        {t.has(`ml.labels.${vulnerability.ml.label}`)
                          ? t(`ml.labels.${vulnerability.ml.label}`)
                          : vulnerability.ml.label}
                      </Badge>
                    )}
                    {vulnerability.ml.criticalProtected && (
                      <Badge variant="light" size="sm" color="error">
                        {t("ml.protected")}
                      </Badge>
                    )}
                  </div>
                  {vulnerability.ml.topFeatures.length > 0 && (
                    <ul className="space-y-1 text-xs">
                      {vulnerability.ml.topFeatures.map((feature) => (
                        <li key={feature.label} className="flex items-center justify-between gap-3">
                          <span className="text-gray-600 dark:text-gray-400">{feature.label}</span>
                          <span
                            className={`font-mono ${feature.raisesRisk ? "text-error-600 dark:text-error-400" : "text-success-600 dark:text-success-400"}`}
                          >
                            {feature.shapValue >= 0 ? "+" : ""}
                            {feature.shapValue.toFixed(3)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="text-xs text-gray-400">{t("ml.note")}</p>
                </div>
              </Section>
            )}

            {remediation?.explanation && (
              <Section title={t("explanation")}>
                <p className="leading-relaxed whitespace-pre-wrap text-gray-600 dark:text-gray-400">
                  {remediation.explanation}
                </p>
              </Section>
            )}

            {/* Patch */}
            <Section title={t("patch")}>
              {patch ? (
                <DiffLines patch={patch} />
              ) : (
                <p className="rounded-xl bg-gray-50 p-4 text-gray-500 dark:bg-white/3 dark:text-gray-400">
                  {remediation?.status === "failed"
                    ? t("patchFailedBody")
                    : vulnerability.severity === "low" || vulnerability.severity === "info"
                      ? t("noPatchLow")
                      : t("noPatch")}
                </p>
              )}
            </Section>

            {remediation?.validation && (
              <Section title={t("validation")}>
                <p className="leading-relaxed whitespace-pre-wrap text-gray-600 dark:text-gray-400">
                  {remediation.validation}
                </p>
              </Section>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 flex flex-wrap items-center justify-end gap-3 border-t border-gray-100 pt-4 dark:border-gray-800">
          {position && (
            <div className="me-auto flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
              <button
                type="button"
                onClick={onPrev}
                disabled={position.index === 0}
                aria-label={t("prev")}
                className="rounded-lg border border-gray-200 px-2 py-1.5 disabled:opacity-40 dark:border-gray-700"
              >
                <span className="inline-block rtl:rotate-180">←</span>
              </button>
              <span className="px-1 font-mono tabular-nums">
                {position.index + 1} / {position.total}
              </span>
              <button
                type="button"
                onClick={onNext}
                disabled={position.index >= position.total - 1}
                aria-label={t("next")}
                className="rounded-lg border border-gray-200 px-2 py-1.5 disabled:opacity-40 dark:border-gray-700"
              >
                <span className="inline-block rtl:rotate-180">→</span>
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            {copiedMd ? t("copied") : t("copyMarkdown")}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            {t("close")}
          </button>
          {patch && (
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-5 py-2 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              <CopyIcon className="h-4 w-4" />
              {copied ? t("copied") : t("copyPatch")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
