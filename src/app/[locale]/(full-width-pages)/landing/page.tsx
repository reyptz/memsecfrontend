import { CodeSnippetBlock } from "@/components/landing/CodeSnippetBlock";
import { FeatureGrid } from "@/components/landing/FeatureGrid";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { LandingHero } from "@/components/landing/LandingHero";
import { SocialProof } from "@/components/landing/SocialProof";
import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Security Audit Platform | Automated Cybersecurity Audits",
  description:
    "Enterprise-grade automated vulnerability auditing, OWASP scanning, and AI copilot code patch generation.",
};

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white font-sans text-gray-900 dark:bg-gray-950 dark:text-white">
      {/* Semantic Header Landmark */}
      <LandingHeader />

      {/* Semantic Main Landmark */}
      <main>
        {/* 1. Hero with headline & single primary CTA */}
        <LandingHero />

        {/* 2. Three-item feature grid */}
        <FeatureGrid />

        {/* 3. Code snippet block with copy button */}
        <CodeSnippetBlock />

        {/* 4. Social proof placeholder with lazy-loaded images */}
        <SocialProof />
      </main>

      {/* Semantic Footer Landmark */}
      <LandingFooter />
    </div>
  );
}
