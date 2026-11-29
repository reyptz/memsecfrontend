import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { SecurityDiffViewer } from "@/components/security/SecurityDiffViewer";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.diff");
  return { title: t("title"), description: t("description") };
}

export default async function DiffViewerPage() {
  const t = await getTranslations("pages.diff");
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle={t("title")} />
      <SecurityDiffViewer />
    </div>
  );
}
