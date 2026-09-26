import { ErrorIcon, ShieldIcon } from "@/icons";
import React from "react";

export function FeatureGrid() {
  const features = [
    {
      icon: <ShieldIcon className="h-6 w-6 text-brand-500" />,
      title: "Automated OWASP & CVE Scanning",
      description:
        "Continuous static and dynamic vulnerability analysis across codebases, dependencies, and container images with zero false positives.",
    },
    {
      icon: <ErrorIcon className="h-6 w-6 text-warning-500" />,
      title: "AI Copilot One-Click Remediation",
      description:
        "Instant code patch recommendations powered by security LLMs to fix SQL injections, XSS, and broken access controls in seconds.",
    },
    {
      icon: (
        <svg className="h-6 w-6 text-success-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
      ),
      title: "ISO 27001 & SOC 2 Compliance",
      description:
        "Generate audit-ready executive reports and track organizational compliance posture across ISO 27001, SOC 2, NIS2, and GDPR.",
    },
  ];

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="text-center max-w-3xl mx-auto mb-12">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl lg:text-4xl">
          Everything You Need for Enterprise Security
        </h2>
        <p className="mt-3 text-base text-gray-600 dark:text-gray-400">
          Built for modern engineering teams to detect, prioritize, and remediate cybersecurity threats effortlessly.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
        {features.map((feature, idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-gray-200 bg-white p-6 shadow-theme-xs transition hover:shadow-lg dark:border-gray-800 dark:bg-white/3"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100 dark:bg-gray-800 mb-5">
              {feature.icon}
            </div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
              {feature.title}
            </h3>
            <p className="mt-2 text-sm text-gray-600 leading-relaxed dark:text-gray-400">
              {feature.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
