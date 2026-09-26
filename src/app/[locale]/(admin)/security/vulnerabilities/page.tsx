import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { VulnerabilitiesTable } from "@/components/security/VulnerabilitiesTable";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Vulnerabilities Audit | Admin Dashboard",
  description: "Filterable list of security vulnerabilities, OWASP Top 10 risks, and AI copilot code patch suggestions.",
};

export default function VulnerabilitiesPage() {
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Vulnerabilities Audit" />
      <VulnerabilitiesTable />
    </div>
  );
}
