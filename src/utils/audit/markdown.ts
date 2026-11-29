import type { Vulnerability } from "./types";

/**
 * A finding as Markdown, ready to paste into a Jira / GitHub / GitLab ticket.
 * Only data from the backend report; nothing is invented.
 */
export function vulnerabilityToMarkdown(v: Vulnerability, repo: { name: string; commitSha: string }): string {
  const location = v.line ? `${v.file}:${v.line}` : v.file;
  const lines = [
    `## [${v.severity.toUpperCase()}] ${v.cwe}${v.title && v.title !== v.cwe ? ` — ${v.title}` : ""}`,
    "",
    `| Field | Value |`,
    `| --- | --- |`,
    `| Repository | ${repo.name} @ \`${repo.commitSha.slice(0, 7)}\` |`,
    `| Location | \`${location}\` |`,
    `| OWASP | ${v.owaspId ? `${v.owaspId}${v.owaspName ? ` ${v.owaspName}` : ""}` : "not mapped"} |`,
    `| MITRE ATT&CK | ${v.mitreId ? `${v.mitreId}${v.mitreName ? ` ${v.mitreName}` : ""}` : "not mapped"} |`,
  ];
  if (v.tool) lines.push(`| Detected by | ${v.tool}${v.toolVersion ? ` ${v.toolVersion}` : ""}${v.source ? ` (${v.source})` : ""} |`);
  if (v.confidence !== null) lines.push(`| Scanner confidence | ${Math.round(v.confidence * 100)}% |`);
  if (v.detectionStatus) lines.push(`| SAST/DAST correlation | ${v.detectionStatus}${v.dynamicallyVerified ? " (exploitable)" : ""} |`);
  if (v.ml?.probability != null) lines.push(`| ML true-positive probability | ${Math.round(v.ml.probability * 100)}% |`);

  if (v.message) lines.push("", "### Finding", "", v.message);
  const r = v.remediation;
  if (r?.status === "generated") {
    if (r.explanation) lines.push("", "### Explanation", "", r.explanation);
    if (r.patch) lines.push("", "### Proposed patch (AI, review before applying)", "", "```diff", r.patch, "```");
    if (r.validation) lines.push("", "### How to validate", "", r.validation);
  }
  return lines.join("\n");
}
