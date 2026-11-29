import ExecutiveReport from "@/components/security/report/ExecutiveReport";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.report");
  return { title: t("title"), description: t("description") };
}

export default function ExecutiveReportPage() {
  return <ExecutiveReport />;
}
