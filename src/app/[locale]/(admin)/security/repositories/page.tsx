import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { RepositoriesList } from "@/components/security/RepositoriesList";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.repositories");
  return { title: t("title"), description: t("description") };
}

export default async function RepositoriesPage() {
  const t = await getTranslations("pages.repositories");
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle={t("title")} />
      <RepositoriesList />
    </div>
  );
}
