import { cn } from "@/utils";
import { classifyDiffLine, type DiffLineKind } from "@/utils/audit/diff";
import React from "react";

const LINE_STYLES: Record<DiffLineKind, string> = {
  added: "bg-success-500/15 text-success-400",
  removed: "bg-error-500/15 text-error-400",
  hunk: "text-brand-300",
  meta: "text-gray-500",
  context: "text-gray-300",
};

/** Unified diff rendered as text (never as HTML), one coloured row per line. */
export default function DiffLines({
  patch,
  className,
}: {
  patch: string;
  className?: string;
}) {
  const lines = patch.split(/\r?\n/);
  return (
    <pre
      className={cn(
        "overflow-x-auto rounded-xl border border-gray-200 bg-gray-900 py-3 font-mono text-xs leading-relaxed dark:border-gray-800",
        className,
      )}
    >
      <code>
        {lines.map((line, index) => (
          <span
            // Diff lines have no identity of their own: index is the key.
            key={index}
            className={cn(
              "block whitespace-pre px-4",
              LINE_STYLES[classifyDiffLine(line, lines[index + 1])],
            )}
          >
            {line === "" ? " " : line}
          </span>
        ))}
      </code>
    </pre>
  );
}
