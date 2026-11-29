import { cn } from "@/utils";
import React from "react";

/** Card shell shared by the command-center widgets. */
export default function Panel({
  title,
  subtitle,
  actions,
  className,
  children,
}: {
  title: string;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        "relative overflow-hidden rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900/60",
        className,
      )}
    >
      <header className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-theme-sm font-semibold tracking-wide text-gray-800 uppercase dark:text-white/90">
            {title}
          </h3>
          {subtitle && <p className="mt-0.5 text-theme-xs text-gray-500 dark:text-gray-400">{subtitle}</p>}
        </div>
        {actions && <div className="shrink-0">{actions}</div>}
      </header>
      {children}
    </section>
  );
}

/** Severity → solid / soft token classes, used by heat cells and dots. */
export const SEVERITY_TONE = {
  critical: { solid: "bg-error-500", soft: "bg-error-500/15 text-error-700 dark:text-error-300", ring: "ring-error-500/40" },
  high: { solid: "bg-orange-500", soft: "bg-orange-500/15 text-orange-700 dark:text-orange-300", ring: "ring-orange-500/40" },
  medium: { solid: "bg-warning-500", soft: "bg-warning-500/15 text-warning-700 dark:text-warning-300", ring: "ring-warning-500/40" },
  low: { solid: "bg-success-500", soft: "bg-success-500/15 text-success-700 dark:text-success-300", ring: "ring-success-500/40" },
  info: { solid: "bg-gray-400", soft: "bg-gray-400/15 text-gray-600 dark:text-gray-300", ring: "ring-gray-400/40" },
} as const;
