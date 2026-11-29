import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { VulnerabilitiesTable } from "@/components/security/VulnerabilitiesTable";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.vulnerabilities");
  return { title: t("title"), description: t("description") };
}

export default async function VulnerabilitiesPage() {
  const t = await getTranslations("pages.vulnerabilities");
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle={t("title")} />
      {/* useSearchParams (deep links) needs a Suspense boundary. */}
      <Suspense>
        <VulnerabilitiesTable />
      </Suspense>
    </div>
  );
}
