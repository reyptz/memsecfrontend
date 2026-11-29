"use client";

import Button from "@/components/ui/button/Button";
import { useTranslations } from "next-intl";
import React, { useEffect, useState } from "react";

export default function UserMenu() {
  const t = useTranslations("auth");
  const [email, setEmail] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/auth/me", { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        if (response.status === 401) {
          window.location.assign("/signin");
          return;
        }
        if (!response.ok) return;
        const body: { email?: unknown } = await response.json();
        if (typeof body.email === "string") setEmail(body.email);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  const signOut = async () => {
    setLeaving(true);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    window.location.assign("/signin");
  };

  return (
    <div className="flex items-center gap-3">
      {email && (
        <span className="hidden max-w-56 truncate text-theme-sm text-gray-700 sm:block dark:text-gray-300" title={email}>
          {email}
        </span>
      )}
      <Button size="sm" variant="outline" onClick={() => void signOut()} disabled={leaving}>
        {t("signout")}
      </Button>
    </div>
  );
}
