import { useTranslations } from "next-intl";
import React from "react";

export function LandingFaq() {
  const t = useTranslations("landing.faq");
  const faqs = (["q1", "q2", "q3", "q4"] as const).map((key) => ({
    q: t(`items.${key}.q`),
    a: t(`items.${key}.a`),
  }));

  return (
    <section id="faq" className="border-b border-gray-200 bg-white py-16 dark:border-gray-800 dark:bg-gray-950 sm:py-24">
      <div className="mx-auto max-w-5xl px-6">
        <div className="max-w-xl">
          <h2 className="text-2xl font-bold tracking-tight text-gray-950 dark:text-white sm:text-3xl">
            {t("title")}
          </h2>
          <p className="mt-3 text-base text-gray-600 dark:text-gray-400">
            {t("lede")}
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2">
          {faqs.map((faq, idx) => (
            <div key={idx} className="border-t border-gray-200 pt-6 dark:border-gray-800">
              <h3 className="text-base font-semibold text-gray-950 dark:text-white">
                {faq.q}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-400">
                {faq.a}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
