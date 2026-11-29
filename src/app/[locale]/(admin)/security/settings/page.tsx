import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { ReportExport } from "@/components/security/ReportExport";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.export");
  return { title: t("title"), description: t("description") };
}

export default async function ExportPage() {
  const t = await getTranslations("pages.export");
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle={t("title")} />
      <ReportExport />
    </div>
  );
}
