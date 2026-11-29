"use client";

import Badge from "@/components/ui/badge/Badge";
import type { Severity } from "@/utils/audit/types";
import { useTranslations } from "next-intl";
import React from "react";

const COLORS = {
  critical: "error",
  high: "warning",
  medium: "info",
  low: "light",
  info: "light",
} as const satisfies Record<Severity, "error" | "warning" | "info" | "light">;

export default function SeverityBadge({
  severity,
  size = "md",
  children,
}: {
  severity: Severity;
  size?: "sm" | "md";
  /** Extra text appended after the label, e.g. a score penalty. */
  children?: React.ReactNode;
}) {
  const t = useTranslations("security.severity");
  return (
    <Badge variant="light" color={COLORS[severity]} size={size}>
      {t(severity)}
      {children}
    </Badge>
  );
}
