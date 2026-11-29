import { useTranslations } from "next-intl";
import React from "react";

export function LandingEditorial() {
  const t = useTranslations("landing.features");
  const points = (["f1", "f2", "f3", "f4"] as const).map((key, index) => ({
    number: String(index + 1).padStart(2, "0"),
    title: t(`items.${key}.title`),
    description: t(`items.${key}.description`),
  }));

  return (
    <section id="features" className="border-b border-gray-200 bg-white py-16 dark:border-gray-800 dark:bg-gray-950 sm:py-24">
      <div className="mx-auto max-w-5xl px-6">
        <div className="max-w-xl">
          <h2 className="text-2xl font-bold tracking-tight text-gray-950 dark:text-white sm:text-3xl">
            {t("title")}
          </h2>
          <p className="mt-3 text-base text-gray-600 dark:text-gray-400">
            {t("lede")}
          </p>
        </div>

        {/* 2-column editorial list (NOT 3 icon boxes in a row) */}
        <div className="mt-12 divide-y divide-gray-200 dark:divide-gray-800 border-y border-gray-200 dark:border-gray-800">
          {points.map((point) => (
            <div key={point.number} className="grid grid-cols-1 gap-4 py-8 sm:grid-cols-12 sm:gap-8">
              <div className="sm:col-span-4 flex items-baseline gap-4">
                <span className="font-mono text-xs font-semibold text-gray-400 dark:text-gray-500">
                  {point.number}
                </span>
                <h3 className="text-base font-semibold text-gray-950 dark:text-white">
                  {point.title}
                </h3>
              </div>
              <div className="sm:col-span-8">
                <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-400">
                  {point.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
