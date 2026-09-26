import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { RepositoriesList } from "@/components/security/RepositoriesList";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Monitored Repositories | Admin Dashboard",
  description: "Monitored GitHub and GitLab repositories with automated security vulnerability scanning.",
};

export default function RepositoriesPage() {
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Monitored Repositories" />
      <RepositoriesList />
    </div>
  );
}
