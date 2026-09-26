import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { SecurityMetrics } from "@/components/security/SecurityMetrics";
import { VulnerabilitySeverityChart } from "@/components/security/VulnerabilitySeverityChart";
import { ThreatActivityFeed } from "@/components/security/ThreatActivityFeed";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Security Audit Overview | Admin Dashboard",
  description: "Overview of cybersecurity vulnerability audits, compliance scores, and threat telemetry.",
};

export default function SecurityOverviewPage() {
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Security Overview" />
      
      {/* KPI Cards */}
      <SecurityMetrics />

      {/* Charts & Activity Feed */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <VulnerabilitySeverityChart />
        </div>
        <div className="lg:col-span-7">
          <ThreatActivityFeed />
        </div>
      </div>
    </div>
  );
}
