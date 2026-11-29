import { LandingEditorial } from "@/components/landing/LandingEditorial";
import { LandingFaq } from "@/components/landing/LandingFaq";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { LandingHero } from "@/components/landing/LandingHero";
import { LandingHowItWorks } from "@/components/landing/LandingHowItWorks";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import React from "react";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("landing.meta");
  return { title: { absolute: t("title") }, description: t("description") };
}

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white font-sans text-gray-950 dark:bg-gray-950 dark:text-gray-100">
      {/* 1. Quiet, minimal header */}
      <LandingHeader />

      {/* 2. Main content */}
      <main>
        {/* Hero with direct headline and clean dashboard preview */}
        <LandingHero />

        {/* 3-step clean workflow */}
        <LandingHowItWorks />

        {/* 2-column editorial features (NO 3 icon boxes in a row) */}
        <LandingEditorial />

        {/* Clear, direct FAQ */}
        <LandingFaq />
      </main>

      {/* 3. Minimal footer */}
      <LandingFooter />
    </div>
  );
}
