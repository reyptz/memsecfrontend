"use client";

import Badge from "@/components/ui/badge/Badge";
import ComponentCard from "@/components/common/ComponentCard";
import React, { useState } from "react";

export function SecuritySettingsForm() {
  const [frameworks, setFrameworks] = useState({
    iso27001: true,
    soc2: true,
    gdpr: true,
    nis2: true,
    hipaa: false,
  });

  const [exporting, setExporting] = useState<string | null>(null);

  const toggleFramework = (key: keyof typeof frameworks) => {
    setFrameworks((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleExport = (format: string) => {
    setExporting(format);
    setTimeout(() => {
      setExporting(null);
      alert(`Security Audit Report exported successfully in ${format.toUpperCase()} format!`);
    }, 1200);
  };

  return (
    <div className="space-y-6">
      {/* Report Generator */}
      <ComponentCard title="Audit Report Generator">
        <div className="space-y-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Generate executive compliance and technical vulnerability audit reports for stakeholders.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={() => handleExport("PDF")}
              disabled={!!exporting}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-xs font-medium text-white hover:bg-brand-600 transition"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              {exporting === "PDF" ? "Generating PDF..." : "Export Executive PDF"}
            </button>

            <button
              onClick={() => handleExport("JSON")}
              disabled={!!exporting}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 transition"
            >
              Export Machine JSON
            </button>

            <button
              onClick={() => handleExport("CSV")}
              disabled={!!exporting}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 transition"
            >
              Export CSV Spreadsheet
            </button>
          </div>
        </div>
      </ComponentCard>

      {/* Compliance Frameworks */}
      <ComponentCard title="Active Compliance Standards">
        <div className="space-y-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Select security standards to enforce during automated CI/CD audits.
          </p>

          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {[
              { id: "iso27001", name: "ISO/IEC 27001:2022", desc: "Information Security Management System Controls" },
              { id: "soc2", name: "SOC 2 Type II (AICPA)", desc: "Trust Services Criteria for Security, Availability & Confidentiality" },
              { id: "gdpr", name: "EU GDPR Article 32", desc: "Security of Processing & Data Protection Compliance" },
              { id: "nis2", name: "EU NIS 2 Directive", desc: "Cybersecurity Risk-Management Measures for Essential Entities" },
              { id: "hipaa", name: "HIPAA Security Rule", desc: "Technical Safeguards for Electronic Protected Health Information" },
            ].map((item) => {
              const active = frameworks[item.id as keyof typeof frameworks];
              return (
                <div key={item.id} className="flex items-center justify-between py-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-semibold text-gray-800 dark:text-white">
                        {item.name}
                      </h4>
                      {active && (
                        <Badge variant="light" color="success">
                          ACTIVE
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">{item.desc}</p>
                  </div>

                  <button
                    onClick={() => toggleFramework(item.id as keyof typeof frameworks)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      active ? "bg-brand-500" : "bg-gray-300 dark:bg-gray-700"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        active ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </ComponentCard>
    </div>
  );
}
