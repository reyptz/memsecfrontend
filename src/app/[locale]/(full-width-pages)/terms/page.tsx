import { LandingFooter } from "@/components/landing/LandingFooter";
import { LandingHeader } from "@/components/landing/LandingHeader";
import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Terms & Conditions | Security Audit Platform",
  description: "Review the Terms of Service and Conditions for using the Security Audit Platform.",
  openGraph: {
    title: "Terms & Conditions | Security Audit Platform",
    description: "Review the Terms of Service and Conditions for using the Security Audit Platform.",
    images: ["/images/og-image.png"],
  },
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-white font-sans text-gray-900 dark:bg-gray-950 dark:text-white">
      <LandingHeader />

      <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
          Terms & Conditions
        </h1>
        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
          Last updated: {new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
        </p>

        <div className="mt-8 space-y-6 text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
          <section>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
              1. Acceptance of Terms
            </h2>
            <p>
              By accessing or using the Security Audit Platform, you agree to be bound by these Terms of Service and all applicable cybersecurity and data protection regulations.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
              2. Authorized Security Auditing
            </h2>
            <p>
              You represent and warrant that you own or have explicit authorization to perform vulnerability scans, AST analysis, and security audits on any software repository or endpoint submitted to the service.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
              3. Service Availability and SLAs
            </h2>
            <p>
              While we strive for 99.9% uptime, automated scans and AI patch suggestions are provided on an "as is" and "as available" basis without warranties of zero false negatives.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
              4. Limitation of Liability
            </h2>
            <p>
              In no event shall the Security Audit Platform or its providers be liable for indirect, incidental, or consequential damages resulting from unauthorized system breaches on unpatched target systems.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
              5. Governing Law
            </h2>
            <p>
              These Terms shall be governed by and construed in accordance with standard international software and compliance laws.
            </p>
          </section>
        </div>
      </main>

      <LandingFooter />
    </div>
  );
}
