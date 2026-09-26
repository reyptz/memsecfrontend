"use client";

import Badge from "@/components/ui/badge/Badge";
import React from "react";

type Activity = {
  id: string;
  type: string;
  target: string;
  severity: "critical" | "high" | "medium" | "low";
  timestamp: string;
  status: "Detected" | "Investigating" | "Resolved" | "Mitigated";
};

const activities: Activity[] = [
  {
    id: "SEC-9021",
    type: "SQL Injection Vulnerability",
    target: "auth-service /api/v1/login",
    severity: "critical",
    timestamp: "12 mins ago",
    status: "Investigating",
  },
  {
    id: "SEC-9020",
    type: "Unsanitized SVG XSS Vector",
    target: "user-profile /upload-avatar",
    severity: "high",
    timestamp: "45 mins ago",
    status: "Detected",
  },
  {
    id: "SEC-9019",
    type: "Outdated Dependency (axios 0.21.1)",
    target: "package.json",
    severity: "medium",
    timestamp: "2 hours ago",
    status: "Mitigated",
  },
  {
    id: "SEC-9018",
    type: "Permissive CORS Header Origin (*)",
    target: "next.config.ts",
    severity: "low",
    timestamp: "5 hours ago",
    status: "Resolved",
  },
];

export function ThreatActivityFeed() {
  const getBadgeColor = (severity: Activity["severity"]) => {
    switch (severity) {
      case "critical":
        return "error";
      case "high":
        return "warning";
      case "medium":
        return "info";
      default:
        return "light";
    }
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/3 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
            Recent Security Activity
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Real-time threat detection and vulnerability alerts
          </p>
        </div>
        <button className="text-xs font-medium text-brand-500 hover:text-brand-600 dark:text-brand-400">
          View All Logs
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-start text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-start text-xs font-semibold text-gray-500 dark:border-gray-800 dark:text-gray-400">
              <th className="pb-3 text-start pe-4">ID</th>
              <th className="pb-3 text-start pe-4">Threat Type</th>
              <th className="pb-3 text-start pe-4">Target Component</th>
              <th className="pb-3 text-start pe-4">Severity</th>
              <th className="pb-3 text-start pe-4">Time</th>
              <th className="pb-3 text-end">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {activities.map((item) => (
              <tr key={item.id} className="hover:bg-gray-50/50 dark:hover:bg-white/1">
                <td className="py-3.5 pe-4 font-medium text-gray-800 dark:text-white/90">
                  {item.id}
                </td>
                <td className="py-3.5 pe-4 font-medium text-gray-700 dark:text-gray-300">
                  {item.type}
                </td>
                <td className="py-3.5 pe-4 text-xs font-mono text-gray-500 dark:text-gray-400">
                  {item.target}
                </td>
                <td className="py-3.5 pe-4">
                  <Badge variant="light" color={getBadgeColor(item.severity)}>
                    {item.severity.toUpperCase()}
                  </Badge>
                </td>
                <td className="py-3.5 pe-4 text-xs text-gray-400 dark:text-gray-500">
                  {item.timestamp}
                </td>
                <td className="py-3.5 text-end">
                  <span className="inline-flex items-center rounded-md bg-gray-100 px-2 py-1 text-xs font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                    {item.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
