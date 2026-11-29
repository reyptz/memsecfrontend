import { useTranslations } from "next-intl";
import React from "react";

export function LandingHowItWorks() {
  const t = useTranslations("landing.how");
  const steps = (["s1", "s2", "s3"] as const).map((key) => ({
    step: t(`steps.${key}.step`),
    title: t(`steps.${key}.title`),
    detail: t(`steps.${key}.detail`),
  }));

  return (
    <section id="about" className="border-b border-gray-200 bg-gray-50 py-16 dark:border-gray-800 dark:bg-gray-900 sm:py-24">
      <div className="mx-auto max-w-5xl px-6">
        <div className="max-w-xl">
          <h2 className="text-2xl font-bold tracking-tight text-gray-950 dark:text-white sm:text-3xl">
            {t("title")}
          </h2>
          <p className="mt-3 text-base text-gray-600 dark:text-gray-400">
            {t("lede")}
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-3">
          {steps.map((item, idx) => (
            <div key={idx} className="border-t border-gray-200 pt-6 dark:border-gray-800">
              <span className="font-mono text-xs font-semibold text-gray-400 dark:text-gray-500">
                {item.step}
              </span>
              <h3 className="mt-2 text-base font-semibold text-gray-950 dark:text-white">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-400">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
