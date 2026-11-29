import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { SecurityOverview } from "@/components/security/SecurityOverview";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.overview");
  return { title: t("title"), description: t("description") };
}

export default async function SecurityOverviewPage() {
  const t = await getTranslations("pages.overview");
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle={t("title")} />
      <SecurityOverview />
    </div>
  );
}
