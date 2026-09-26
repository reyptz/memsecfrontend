"use client";

import Badge from "@/components/ui/badge/Badge";
import { ErrorIcon, InfoIcon, ShieldIcon } from "@/icons";
import React, { useState } from "react";
import { LLMPromptDrawer, type VulnerabilityItem } from "./LLMPromptDrawer";

const vulnerabilitiesData: VulnerabilityItem[] = [
  {
    id: "VULN-101",
    title: "SQL Injection in Login Authentication Endpoint",
    cve: "CVE-2024-21887",
    cvss: 9.8,
    severity: "critical",
    owasp: "A03:2021-Injection",
    component: "Auth Microservice",
    file: "src/controllers/auth.ts",
    line: "L142",
    description:
      "Unsanitized user input passed directly into database raw SQL query allowing full authentication bypass and unauthorized database read/write access.",
    remediationPrompt:
      "Refactor src/controllers/auth.ts line 142 to use parameterized ORM queries instead of raw string interpolation SQL queries.",
    suggestedPatch: `- const query = "SELECT * FROM users WHERE email = '" + req.body.email + "'";\n+ const query = "SELECT * FROM users WHERE email = $1";\n+ const user = await db.query(query, [req.body.email]);`,
  },
  {
    id: "VULN-102",
    title: "Reflected Cross-Site Scripting (XSS) in Profile Avatar Upload",
    cve: "CVE-2024-29001",
    cvss: 8.5,
    severity: "high",
    owasp: "A03:2021-Injection",
    component: "User Profile Service",
    file: "src/components/user/AvatarUpload.tsx",
    line: "L58",
    description:
      "Uploaded SVG files are rendered directly without HTML sanitization, allowing arbitrary JavaScript execution in victim user browsers.",
    remediationPrompt:
      "Sanitize SVG uploads using DOMPurify or strip embedded <script> tags before rendering in AvatarUpload.tsx.",
    suggestedPatch: `- <div dangerouslySetInnerHTML={{ __html: svgContent }} />\n+ <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(svgContent) }} />`,
  },
  {
    id: "VULN-103",
    title: "Outdated Dependency with Known Remote Code Execution",
    cve: "CVE-2023-45853",
    cvss: 7.2,
    severity: "high",
    owasp: "A06:2021-Vulnerable Components",
    component: "Core API Package",
    file: "package.json",
    line: "L24",
    description:
      "Package dependency zlib version 1.2.11 contains a heap-based buffer overflow vulnerability.",
    remediationPrompt:
      "Upgrade dependency zlib to version >= 1.3 in package.json and run npm audit fix.",
    suggestedPatch: `- "zlib": "1.2.11"\n+ "zlib": "1.3.0"`,
  },
  {
    id: "VULN-104",
    title: "Insecure Direct Object Reference (IDOR) in Invoice API",
    cve: "CVE-2024-30112",
    cvss: 6.4,
    severity: "medium",
    owasp: "A01:2021-Broken Access Control",
    component: "Billing API",
    file: "src/routes/invoices.ts",
    line: "L89",
    description:
      "API endpoint /api/invoices/:id does not verify ownership authorization before returning financial invoice details.",
    remediationPrompt:
      "Add tenant user ID check middleware before resolving invoice records in src/routes/invoices.ts.",
    suggestedPatch: `+ if (invoice.userId !== req.user.id) {\n+   return res.status(403).json({ error: "Access Denied" });\n+ }`,
  },
  {
    id: "VULN-105",
    title: "Missing Security Headers (Content Security Policy)",
    cve: "CWE-693",
    cvss: 3.8,
    severity: "low",
    owasp: "A05:2021-Security Misconfiguration",
    component: "Frontend Next App",
    file: "next.config.ts",
    line: "L12",
    description:
      "HTTP responses lack Content-Security-Policy (CSP) headers, exposing application to clickjacking and script injection risks.",
    remediationPrompt:
      "Configure standard security headers in next.config.ts including CSP, X-Frame-Options, and X-Content-Type-Options.",
    suggestedPatch: `+ { key: "Content-Security-Policy", value: "default-src 'self'" }`,
  },
];

export function VulnerabilitiesTable() {
  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [selectedVuln, setSelectedVuln] = useState<VulnerabilityItem | null>(null);

  const filteredData = vulnerabilitiesData.filter((item) => {
    const matchesSearch =
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.cve.toLowerCase().includes(search.toLowerCase()) ||
      item.component.toLowerCase().includes(search.toLowerCase());
    const matchesSeverity =
      severityFilter === "all" || item.severity === severityFilter;
    return matchesSearch && matchesSeverity;
  });

  return (
    <div className="space-y-6">
      {/* Controls Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/3">
        <div className="relative flex-1 max-w-md">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search CVE, vulnerability, component..."
            className="w-full rounded-xl border border-gray-300 bg-gray-50 py-2 ps-10 pe-4 text-sm text-gray-800 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          />
          <svg className="absolute start-3 top-2.5 h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>

        <div className="flex items-center gap-3">
          <label className="text-xs text-gray-500 font-medium dark:text-gray-400">
            Severity:
          </label>
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="rounded-xl border border-gray-300 bg-gray-50 px-3 py-2 text-xs font-medium text-gray-700 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
          >
            <option value="all">All Severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-gray-200 bg-white shadow-theme-xs dark:border-gray-800 dark:bg-white/3 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead className="bg-gray-50 border-b border-gray-100 dark:bg-gray-800/50 dark:border-gray-800">
              <tr className="text-start text-xs font-semibold text-gray-500 dark:text-gray-400">
                <th className="py-3.5 ps-6 text-start">Vulnerability</th>
                <th className="py-3.5 px-4 text-start">CVE / Standards</th>
                <th className="py-3.5 px-4 text-start">Severity</th>
                <th className="py-3.5 px-4 text-start">Component & Location</th>
                <th className="py-3.5 pe-6 text-end">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {filteredData.map((item) => (
                <tr
                  key={item.id}
                  className="hover:bg-gray-50/80 dark:hover:bg-white/2 transition cursor-pointer"
                  onClick={() => setSelectedVuln(item)}
                >
                  <td className="py-4 ps-6 pe-4">
                    <div className="font-semibold text-gray-800 dark:text-white">
                      {item.title}
                    </div>
                    <div className="text-xs text-gray-400 mt-0.5 max-w-lg truncate">
                      {item.description}
                    </div>
                  </td>
                  <td className="py-4 px-4 whitespace-nowrap">
                    <div className="font-mono text-xs font-semibold text-gray-700 dark:text-gray-300">
                      {item.cve}
                    </div>
                    <span className="inline-block mt-1 text-3xs font-medium text-brand-500 bg-brand-50 px-1.5 py-0.5 rounded dark:bg-brand-500/10">
                      {item.owasp}
                    </span>
                  </td>
                  <td className="py-4 px-4 whitespace-nowrap">
                    <Badge
                      variant="light"
                      color={
                        item.severity === "critical"
                          ? "error"
                          : item.severity === "high"
                          ? "warning"
                          : item.severity === "medium"
                          ? "info"
                          : "light"
                      }
                    >
                      {item.severity.toUpperCase()} ({item.cvss})
                    </Badge>
                  </td>
                  <td className="py-4 px-4 whitespace-nowrap">
                    <div className="text-xs font-medium text-gray-800 dark:text-white/90">
                      {item.component}
                    </div>
                    <div className="font-mono text-xs text-gray-400">
                      {item.file}:{item.line}
                    </div>
                  </td>
                  <td className="py-4 pe-6 text-end whitespace-nowrap">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedVuln(item);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-brand-500 hover:text-brand-600 bg-brand-50 dark:bg-brand-500/10 px-3 py-1.5 rounded-lg transition"
                    >
                      Fix Code
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Drawer Component */}
      <LLMPromptDrawer
        vulnerability={selectedVuln}
        isOpen={!!selectedVuln}
        onClose={() => setSelectedVuln(null)}
      />
    </div>
  );
}
