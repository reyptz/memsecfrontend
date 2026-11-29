"use client";

import Button from "@/components/ui/button/Button";
import { useTranslations } from "next-intl";
import React from "react";

export default function RefreshButton({
  onClick,
  refreshing,
}: {
  onClick: () => void;
  refreshing: boolean;
}) {
  const t = useTranslations("security.state");
  return (
    <Button size="sm" variant="outline" onClick={onClick} disabled={refreshing}>
      {refreshing ? t("refreshing") : t("refresh")}
    </Button>
  );
}
