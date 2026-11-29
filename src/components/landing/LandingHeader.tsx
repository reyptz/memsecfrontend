"use client";

import { ThemeToggleButton } from "@/components/common/ThemeToggleButton";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import Image from "next/image";
import React from "react";

export function LandingHeader() {
  const t = useTranslations("landing.nav");
  return (
    <header className="border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2">
            <Image
              src="/images/logo/logo.svg"
              alt="Vigil"
              width={104}
              height={24}
              priority
              className="dark:hidden"
            />
            <Image
              src="/images/logo/logo-dark.svg"
              alt="Vigil"
              width={104}
              height={24}
              priority
              className="hidden dark:block"
            />
          </Link>

          <nav className="hidden sm:flex items-center gap-6 text-sm text-gray-600 dark:text-gray-400">
            <a href="#about" className="hover:text-gray-950 dark:hover:text-white transition-colors">
              {t("about")}
            </a>
            <a href="#features" className="hover:text-gray-950 dark:hover:text-white transition-colors">
              {t("features")}
            </a>
            <a href="#faq" className="hover:text-gray-950 dark:hover:text-white transition-colors">
              {t("faq")}
            </a>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <ThemeToggleButton />

          <Link
            href="/signin"
            className="text-sm font-medium text-gray-600 hover:text-gray-950 dark:text-gray-400 dark:hover:text-white transition-colors px-2 py-1"
          >
            {t("signin")}
          </Link>

          <Link
            href="/signup"
            className="rounded-md bg-gray-950 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-gray-800 active:translate-y-px dark:bg-white dark:text-gray-950 dark:hover:bg-gray-200 transition-colors"
          >
            {t("signup")}
          </Link>
        </div>
      </div>
    </header>
  );
}
