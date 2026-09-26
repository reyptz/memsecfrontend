import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { SecurityDiffViewer } from "@/components/security/SecurityDiffViewer";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Security Diff Viewer | Admin Dashboard",
  description: "Compare security posture score impact before vs after applying code patches.",
};

export default function DiffViewerPage() {
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Security Diff Viewer" />
      <SecurityDiffViewer />
    </div>
  );
}
