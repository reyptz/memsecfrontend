import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import Image from "next/image";
import React from "react";

export function LandingFooter() {
  const t = useTranslations("landing.footer");
  return (
    <footer className="bg-white py-12 dark:bg-gray-950">
      <div className="mx-auto max-w-5xl px-6">
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <Link href="/" className="flex items-center gap-2">
            <Image
              src="/images/logo/logo.svg"
              alt="Vigil"
              width={96}
              height={22}
              loading="lazy"
              className="dark:hidden"
            />
            <Image
              src="/images/logo/logo-dark.svg"
              alt="Vigil"
              width={96}
              height={22}
              loading="lazy"
              className="hidden dark:block"
            />
          </Link>

          <div className="flex flex-wrap items-center gap-6 text-xs text-gray-500 dark:text-gray-400">
            <Link href="/security" className="hover:text-gray-950 dark:hover:text-white transition-colors">
              {t("dashboard")}
            </Link>
            <Link href="/signin" className="hover:text-gray-950 dark:hover:text-white transition-colors">
              {t("signin")}
            </Link>
            <Link href="/signup" className="hover:text-gray-950 dark:hover:text-white transition-colors">
              {t("signup")}
            </Link>
          </div>
        </div>

        <div className="mt-8 border-t border-gray-100 pt-6 text-xs text-gray-400 dark:border-gray-900 dark:text-gray-500">
          {t("tagline")}
        </div>
      </div>
    </footer>
  );
}
