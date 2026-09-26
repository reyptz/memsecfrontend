import { LandingFooter } from "@/components/landing/LandingFooter";
import { LandingHeader } from "@/components/landing/LandingHeader";
import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Privacy Policy | Security Audit Platform",
  description: "Learn how we collect, protect, and handle your data on the Security Audit Platform.",
  openGraph: {
    title: "Privacy Policy | Security Audit Platform",
    description: "Learn how we collect, protect, and handle your data on the Security Audit Platform.",
    images: ["/images/og-image.png"],
  },
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-white font-sans text-gray-900 dark:bg-gray-950 dark:text-white">
      <LandingHeader />

      <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
          Last updated: {new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
        </p>

        <div className="mt-8 space-y-6 text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
          <section>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
              1. Information We Collect
            </h2>
            <p>
              We collect information you provide directly to us when using our automated vulnerability scanning and security posture management tools. This includes account metadata, repository configuration parameters, and contact information.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
              2. How We Use Your Information
            </h2>
            <p>
              Your data is processed strictly for performing automated cybersecurity audits, generating AI-powered code patch suggestions, maintaining ISO 27001 / SOC 2 compliance records, and sending critical security alert notifications.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
              3. Code Base Data Confidentiality & Protection
            </h2>
            <p>
              We do not store or retain your source code after static AST analysis is completed. All scans execute in ephemeral, encrypted sandbox containers.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
              4. Cookies and Local Storage
            </h2>
            <p>
              We use essential session cookies and local storage tokens to maintain user authentication states and preference choices.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
              5. Contact Us
            </h2>
            <p>
              If you have any questions about this Privacy Policy, please contact our Security Compliance team at <span className="font-mono text-brand-500">privacy@example.com</span>.
            </p>
          </section>
        </div>
      </main>

      <LandingFooter />
    </div>
  );
}
