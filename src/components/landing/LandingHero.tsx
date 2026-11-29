import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import React from "react";

const ROWS = ["clone", "sast", "deps", "dast", "ml", "fix"] as const;

export function LandingHero() {
  const t = useTranslations("landing.hero");
  return (
    <section className="border-b border-gray-200 bg-white pt-20 pb-16 dark:border-gray-800 dark:bg-gray-950 sm:pt-28 sm:pb-24">
      <div className="mx-auto max-w-5xl px-6">
        {/* Directly the headline, no badge above */}
        <h1 className="max-w-3xl text-4xl font-extrabold tracking-tight text-gray-950 dark:text-white sm:text-6xl sm:leading-[1.1]">
          {t("title")}
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-gray-600 dark:text-gray-400">{t("lede")}</p>

        {/* Clean, tactile actions */}
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Link
            href="/signup"
            className="inline-flex items-center justify-center rounded-md bg-gray-950 px-5 py-3 text-sm font-medium text-white hover:bg-gray-800 active:translate-y-px dark:bg-white dark:text-gray-950 dark:hover:bg-gray-200 transition-colors"
          >
            {t("primary")}
          </Link>
          <Link
            href="/security"
            className="inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-5 py-3 text-sm font-medium text-gray-900 hover:bg-gray-50 active:translate-y-px dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            {t("secondary")}
          </Link>
        </div>

        {/* Product preview: what a scan really does (no invented figures) */}
        <div className="mt-14 overflow-hidden rounded-lg border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between border-b border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-950">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-gray-300 dark:bg-gray-700" />
              <span className="h-2.5 w-2.5 rounded-full bg-gray-300 dark:bg-gray-700" />
              <span className="h-2.5 w-2.5 rounded-full bg-gray-300 dark:bg-gray-700" />
              <span className="ms-3 font-mono text-xs text-gray-500 dark:text-gray-400">{t("previewPath")}</span>
            </div>
            <span className="text-xs text-gray-400">{t("previewNote")}</span>
          </div>
          <div className="p-6">
            <div className="overflow-x-auto rounded border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950">
              <table className="w-full text-start text-xs">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50 text-gray-500 dark:border-gray-800 dark:bg-gray-900/60 dark:text-gray-400">
                    <th className="px-4 py-2.5 text-start font-medium">{t("col.step")}</th>
                    <th className="px-4 py-2.5 text-start font-medium">{t("col.engine")}</th>
                    <th className="px-4 py-2.5 text-start font-medium">{t("col.output")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {ROWS.map((row, index) => (
                    <tr key={row}>
                      <td className="px-4 py-3 font-medium text-gray-950 dark:text-white">
                        <span className="me-2 font-mono text-gray-400">{String(index + 1).padStart(2, "0")}</span>
                        {t(`rows.${row}.step`)}
                      </td>
                      <td className="px-4 py-3 font-mono text-gray-500 dark:text-gray-400">{t(`rows.${row}.engine`)}</td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{t(`rows.${row}.output`)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
