"use client";

import Badge from "@/components/ui/badge/Badge";
import React, { useState } from "react";

type Repo = {
  id: string;
  name: string;
  branch: string;
  status: "Secure" | "Action Required" | "Scanning";
  lastScan: string;
  vulnerabilitiesCount: number;
  framework: string;
};

const initialRepos: Repo[] = [
  {
    id: "repo-1",
    name: "acme-corp/auth-service",
    branch: "main",
    status: "Action Required",
    lastScan: "10 mins ago",
    vulnerabilitiesCount: 3,
    framework: "Node.js / Express",
  },
  {
    id: "repo-2",
    name: "acme-corp/billing-api",
    branch: "master",
    status: "Secure",
    lastScan: "1 hour ago",
    vulnerabilitiesCount: 0,
    framework: "Next.js App Router",
  },
  {
    id: "repo-3",
    name: "acme-corp/user-portal-frontend",
    branch: "main",
    status: "Secure",
    lastScan: "3 hours ago",
    vulnerabilitiesCount: 0,
    framework: "React 19 / TypeScript",
  },
  {
    id: "repo-4",
    name: "acme-corp/payment-gateway",
    branch: "staging",
    status: "Action Required",
    lastScan: "Yesterday",
    vulnerabilitiesCount: 2,
    framework: "Go / Microservice",
  },
];

export function RepositoriesList() {
  const [repos, setRepos] = useState<Repo[]>(initialRepos);
  const [scanningId, setScanningId] = useState<string | null>(null);

  const handleScan = (id: string) => {
    setScanningId(id);
    setTimeout(() => {
      setRepos((prev) =>
        prev.map((r) =>
          r.id === id
            ? { ...r, status: "Secure", lastScan: "Just now", vulnerabilitiesCount: 0 }
            : r
        )
      );
      setScanningId(null);
    }, 2000);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
            Monitored Repositories
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Integrated CI/CD security vulnerability scanners
          </p>
        </div>
        <button
          onClick={() => handleScan(repos[0].id)}
          className="rounded-xl bg-brand-500 px-4 py-2 text-xs font-medium text-white hover:bg-brand-600 transition"
        >
          Scan All Repositories
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {repos.map((repo) => {
          const isScanning = scanningId === repo.id;
          return (
            <div
              key={repo.id}
              className="rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs dark:border-gray-800 dark:bg-white/3 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <svg className="h-5 w-5 text-gray-700 dark:text-gray-300" fill="currentColor" viewBox="0 0 24 24">
                      <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
                    </svg>
                    <h4 className="font-semibold text-gray-800 dark:text-white">
                      {repo.name}
                    </h4>
                  </div>
                  <Badge
                    variant="light"
                    color={
                      isScanning
                        ? "info"
                        : repo.status === "Secure"
                        ? "success"
                        : "error"
                    }
                  >
                    {isScanning ? "Scanning..." : repo.status}
                  </Badge>
                </div>

                <div className="mt-3 flex flex-wrap gap-2 text-xs text-gray-500 dark:text-gray-400">
                  <span className="rounded bg-gray-100 px-2 py-0.5 font-mono dark:bg-gray-800">
                    branch: {repo.branch}
                  </span>
                  <span className="rounded bg-gray-100 px-2 py-0.5 dark:bg-gray-800">
                    {repo.framework}
                  </span>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-gray-100 pt-4 dark:border-gray-800">
                <span className="text-xs text-gray-400">
                  Last scan: {repo.lastScan}
                </span>
                <button
                  onClick={() => handleScan(repo.id)}
                  disabled={isScanning}
                  className="text-xs font-medium text-brand-500 hover:text-brand-600 disabled:opacity-50"
                >
                  {isScanning ? "Running AST..." : "Run Security Scan"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
