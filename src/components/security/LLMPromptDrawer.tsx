"use client";

import Badge from "@/components/ui/badge/Badge";
import { CloseIcon, CopyIcon, ShieldIcon } from "@/icons";
import React, { useState } from "react";

export type VulnerabilityItem = {
  id: string;
  title: string;
  cve: string;
  cvss: number;
  severity: "critical" | "high" | "medium" | "low";
  owasp: string;
  component: string;
  file: string;
  line: string;
  description: string;
  remediationPrompt: string;
  suggestedPatch: string;
};

type LLMPromptDrawerProps = {
  vulnerability: VulnerabilityItem | null;
  isOpen: boolean;
  onClose: () => void;
};

export function LLMPromptDrawer({
  vulnerability,
  isOpen,
  onClose,
}: LLMPromptDrawerProps) {
  const [copied, setCopied] = useState(false);
  const [applied, setApplied] = useState(false);

  if (!isOpen || !vulnerability) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(vulnerability.remediationPrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleApplyFix = () => {
    setApplied(true);
    setTimeout(() => {
      setApplied(false);
      onClose();
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-999 flex justify-end bg-black/50 backdrop-blur-xs">
      <div className="w-full max-w-2xl bg-white p-6 shadow-xl dark:bg-gray-900 overflow-y-auto h-full flex flex-col justify-between">
        <div>
          {/* Header */}
          <div className="flex items-center justify-between border-b border-gray-100 pb-4 dark:border-gray-800">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-error-50 text-error-500 dark:bg-error-500/10 dark:text-error-400">
                <ShieldIcon className="h-5 w-5" />
              </div>
              <div>
                <span className="text-xs font-semibold uppercase text-error-500">
                  {vulnerability.severity} Risk ({vulnerability.cvss} CVSS)
                </span>
                <h3 className="text-lg font-bold text-gray-800 dark:text-white">
                  {vulnerability.title}
                </h3>
              </div>
            </div>
            <button
              onClick={onClose}
              className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800 dark:hover:text-gray-200"
            >
              <CloseIcon className="h-5 w-5" />
            </button>
          </div>

          {/* Details */}
          <div className="mt-6 space-y-5 text-sm">
            <div className="grid grid-cols-2 gap-4 rounded-xl bg-gray-50 p-4 dark:bg-white/3">
              <div>
                <span className="text-xs text-gray-400">CVE Identifier</span>
                <p className="font-semibold text-gray-800 dark:text-white/90">
                  {vulnerability.cve}
                </p>
              </div>
              <div>
                <span className="text-xs text-gray-400">OWASP Category</span>
                <p className="font-semibold text-gray-800 dark:text-white/90">
                  {vulnerability.owasp}
                </p>
              </div>
              <div>
                <span className="text-xs text-gray-400">Target File</span>
                <p className="font-mono text-xs text-brand-500">
                  {vulnerability.file}:{vulnerability.line}
                </p>
              </div>
              <div>
                <span className="text-xs text-gray-400">Status</span>
                <div>
                  <Badge variant="light" color="error">
                    UNRESOLVED
                  </Badge>
                </div>
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-gray-800 dark:text-white">
                Vulnerability Description
              </h4>
              <p className="mt-1 text-gray-600 dark:text-gray-400 leading-relaxed">
                {vulnerability.description}
              </p>
            </div>

            {/* Suggested Patch Preview */}
            <div>
              <h4 className="font-semibold text-gray-800 dark:text-white mb-2">
                Suggested Patch Fix
              </h4>
              <div className="rounded-xl border border-gray-200 bg-gray-900 p-4 font-mono text-xs text-gray-200 overflow-x-auto">
                <pre>{vulnerability.suggestedPatch}</pre>
              </div>
            </div>

            {/* LLM Remediation Prompt */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-semibold text-gray-800 dark:text-white flex items-center gap-2">
                  <svg className="h-4 w-4 text-brand-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  AI Copilot Remediation Prompt
                </h4>
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-1 text-xs font-medium text-brand-500 hover:text-brand-600"
                >
                  <CopyIcon className="h-4 w-4" />
                  {copied ? "Copied!" : "Copy Prompt"}
                </button>
              </div>
              <div className="rounded-xl border border-gray-200 bg-brand-50/50 p-4 text-xs text-gray-800 dark:border-brand-500/20 dark:bg-brand-500/5 dark:text-gray-300 font-mono">
                {vulnerability.remediationPrompt}
              </div>
            </div>
          </div>
        </div>

        {/* Action Footer */}
        <div className="mt-8 pt-4 border-t border-gray-100 flex items-center justify-end gap-3 dark:border-gray-800">
          <button
            onClick={onClose}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Cancel
          </button>
          <button
            onClick={handleApplyFix}
            disabled={applied}
            className="rounded-lg bg-brand-500 px-5 py-2 text-sm font-medium text-white hover:bg-brand-600 transition"
          >
            {applied ? "Patch Applied!" : "Apply Automated Fix"}
          </button>
        </div>
      </div>
    </div>
  );
}
