"use client";

import Label from "@/components/form/Label";
import Input from "@/components/form/input/InputField";
import Button from "@/components/ui/button/Button";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import Image from "next/image";
import React, { useState } from "react";

const MIN_PASSWORD_LENGTH = 10;

export function AuthForm({ mode }: { mode: "signin" | "signup" }) {
  const t = useTranslations("auth");
  const signup = mode === "signup";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch(signup ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (response.ok) {
        // Full navigation: the proxy and server routes must see the new cookie.
        window.location.assign("/security");
        return;
      }
      const body: { error?: string; message?: string } | null = await response
        .json()
        .catch(() => null);
      setError(
        body?.message ??
          (body?.error === "unreachable" || body?.error === "timeout"
            ? t("unreachable")
            : t("failed")),
      );
    } catch {
      setError(t("unreachable"));
    }
    setSubmitting(false);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-10 dark:bg-gray-900">
      <div className="w-full max-w-md">
        <Link href="/landing" className="mb-8 flex justify-center">
          <Image className="dark:hidden" src="/images/logo/logo.svg" alt="Vigil" width={150} height={40} priority />
          <Image className="hidden dark:block" src="/images/logo/logo-dark.svg" alt="Vigil" width={150} height={40} priority />
        </Link>

        <form
          onSubmit={submit}
          className="rounded-2xl border border-gray-200 bg-white p-6 shadow-theme-xs sm:p-8 dark:border-gray-800 dark:bg-white/3"
        >
          <h1 className="text-xl font-semibold text-gray-800 dark:text-white/90">
            {signup ? t("signupTitle") : t("signinTitle")}
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {signup ? t("signupSubtitle") : t("signinSubtitle")}
          </p>

          <div className="mt-6 space-y-4">
            <div>
              <Label htmlFor="email">{t("email")}</Label>
              <Input
                id="email"
                type="email"
                name="email"
                autoComplete="email"
                required
                placeholder="vous@entreprise.fr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={submitting}
              />
            </div>
            <div>
              <Label htmlFor="password">{t("password")}</Label>
              <Input
                id="password"
                type="password"
                name="password"
                autoComplete={signup ? "new-password" : "current-password"}
                required
                minLength={signup ? MIN_PASSWORD_LENGTH : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
                hint={signup ? t("passwordHint", { min: MIN_PASSWORD_LENGTH }) : undefined}
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="mt-4 text-sm text-error-600 dark:text-error-400">
              {error}
            </p>
          )}

          <Button type="submit" className="mt-6 w-full" disabled={submitting || !email || !password}>
            {submitting ? t("pending") : signup ? t("signupSubmit") : t("signinSubmit")}
          </Button>

          <p className="mt-5 text-center text-sm text-gray-500 dark:text-gray-400">
            {signup ? t("haveAccount") : t("noAccount")}{" "}
            <Link
              href={signup ? "/signin" : "/signup"}
              className="font-medium text-brand-500 hover:text-brand-600"
            >
              {signup ? t("signinLink") : t("signupLink")}
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
