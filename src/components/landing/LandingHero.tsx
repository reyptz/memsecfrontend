import { Link } from "@/i18n/navigation";
import { ShieldIcon } from "@/icons";
import React from "react";

export function LandingHero() {
  return (
    <section className="relative overflow-hidden pt-12 pb-16 sm:pt-20 sm:pb-24">
      {/* Background Subtle Gradient */}
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(45rem_50rem_at_top,var(--color-brand-500),transparent)] opacity-10" />

      <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-brand-500/20 bg-brand-50/50 px-3.5 py-1 text-xs font-semibold text-brand-600 dark:bg-brand-500/10 dark:text-brand-400 mb-6">
          <ShieldIcon className="h-4 w-4" />
          Enterprise Cybersecurity Platform 2.0
        </div>

        {/* Single Headline */}
        <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-5xl lg:text-6xl leading-tight">
          Automated Vulnerability Auditing & Continuous Security Posture
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-base text-gray-600 dark:text-gray-400 sm:text-lg">
          Detect OWASP Top 10 risks, eliminate critical CVEs, and generate instant AI copilot patches for your engineering codebases.
        </p>

        {/* Single Primary CTA */}
        <div className="mt-8 flex justify-center">
          <Link
            href="/security"
            className="inline-flex items-center gap-2 rounded-2xl bg-brand-500 px-8 py-4 text-base font-semibold text-white hover:bg-brand-600 transition shadow-lg hover:shadow-xl"
          >
            Start Free Security Audit
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  );
}
