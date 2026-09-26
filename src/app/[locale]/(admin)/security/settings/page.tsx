import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { SecuritySettingsForm } from "@/components/security/SecuritySettingsForm";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Security Settings & Export | Admin Dashboard",
  description: "Configure compliance frameworks (ISO 27001, SOC 2, NIS2) and export executive security audit reports.",
};

export default function SecuritySettingsPage() {
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Security Settings & Export" />
      <SecuritySettingsForm />
    </div>
  );
}
