"use client";

import { ArrowDownIcon, ArrowUpIcon, ErrorIcon, ShieldIcon } from "@/icons";
import React from "react";

export function SecurityMetrics() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 md:gap-6">
      {/* Security Score */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs dark:border-gray-800 dark:bg-white/3">
        <div className="flex items-center justify-between">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/10 dark:text-brand-400">
            <ShieldIcon className="h-6 w-6" />
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-success-50 px-2.5 py-1 text-xs font-medium text-success-600 dark:bg-success-500/10 dark:text-success-400">
            <ArrowUpIcon className="h-3 w-3" />
            +4.2%
          </span>
        </div>
        <div className="mt-4">
          <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
            Overall Security Score
          </span>
          <h4 className="mt-1 text-2xl font-bold text-gray-800 dark:text-white/90">
            88 / 100
          </h4>
          <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">
            Grade A- (Low Risk Level)
          </p>
        </div>
      </div>

      {/* Critical Vulnerabilities */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs dark:border-gray-800 dark:bg-white/3">
        <div className="flex items-center justify-between">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-error-50 text-error-500 dark:bg-error-500/10 dark:text-error-400">
            <ErrorIcon className="h-6 w-6" />
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-success-50 px-2.5 py-1 text-xs font-medium text-success-600 dark:bg-success-500/10 dark:text-success-400">
            <ArrowDownIcon className="h-3 w-3" />
            -3 fixed
          </span>
        </div>
        <div className="mt-4">
          <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
            Open Vulnerabilities
          </span>
          <h4 className="mt-1 text-2xl font-bold text-gray-800 dark:text-white/90">
            14
          </h4>
          <p className="mt-1 text-xs text-error-500 font-medium">
            2 Critical, 4 High, 8 Medium
          </p>
        </div>
      </div>

      {/* Audited Repositories */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs dark:border-gray-800 dark:bg-white/3">
        <div className="flex items-center justify-between">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-light-50 text-blue-light-500 dark:bg-blue-light-500/10 dark:text-blue-light-400">
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
            </svg>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
            100% Monitored
          </span>
        </div>
        <div className="mt-4">
          <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
            Scanned Repositories
          </span>
          <h4 className="mt-1 text-2xl font-bold text-gray-800 dark:text-white/90">
            28 / 28
          </h4>
          <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">
            Last scan 14 mins ago
          </p>
        </div>
      </div>

      {/* Compliance Frameworks */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs dark:border-gray-800 dark:bg-white/3">
        <div className="flex items-center justify-between">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-warning-50 text-warning-500 dark:bg-warning-500/10 dark:text-warning-400">
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-success-50 px-2.5 py-1 text-xs font-medium text-success-600 dark:bg-success-500/10 dark:text-success-400">
            ISO 27001 Compliant
          </span>
        </div>
        <div className="mt-4">
          <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
            Compliance Index
          </span>
          <h4 className="mt-1 text-2xl font-bold text-gray-800 dark:text-white/90">
            94%
          </h4>
          <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">
            SOC 2, GDPR, NIS2 Ready
          </p>
        </div>
      </div>
    </div>
  );
}
