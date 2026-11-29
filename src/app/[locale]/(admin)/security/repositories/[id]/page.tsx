import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import RepositoryHistory from "@/components/security/history/RepositoryHistory";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.history");
  return { title: t("title"), description: t("description") };
}

export default async function RepositoryHistoryPage({ params }: { params: Promise<{ id: string }> }) {
  const t = await getTranslations("pages.history");
  const { id } = await params;
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle={t("title")} />
      <RepositoryHistory id={id} />
    </div>
  );
}
