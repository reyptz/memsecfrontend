import { flawKey } from "./normalize";
import type { AuditReport, FlawRef, Severity, Vulnerability } from "./types";

export type ActivityStatus = "new" | "resolved" | "open";

export interface ActivityItem {
  id: string;
  cwe: string;
  /** OWASP category name when the backend provided it. */
  category: string | null;
  mitreId: string | null;
  location: string;
  severity: Severity;
  status: ActivityStatus;
}

function location(file: string, line: string): string {
  return line ? `${file}:${line}` : file;
}

function fromFlaw(
  flaw: FlawRef,
  status: ActivityStatus,
  known: Map<string, Vulnerability>,
): ActivityItem {
  const id = flawKey(flaw.cwe, flaw.file, flaw.line);
  return {
    id: `${status}:${id}`,
    cwe: flaw.cwe,
    category: known.get(id)?.owaspName ?? null,
    mitreId: flaw.mitreId,
    location: location(flaw.file, flaw.line),
    severity: flaw.severity,
    status,
  };
}

/**
 * Activity shown on the overview: what changed since the previous audit
 * (new / resolved flaws), completed with the highest-severity open flaws.
 */
export function buildActivity(
  report: AuditReport,
  limit = 8,
): ActivityItem[] {
  const known = new Map(report.vulnerabilities.map((v) => [v.id, v]));
  const items: ActivityItem[] = [];
  const listed = new Set<string>();

  if (report.evolution) {
    for (const flaw of report.evolution.introduced) {
      items.push(fromFlaw(flaw, "new", known));
      listed.add(flawKey(flaw.cwe, flaw.file, flaw.line));
    }
    for (const flaw of report.evolution.eliminated) {
      items.push(fromFlaw(flaw, "resolved", known));
    }
  }

  // `vulnerabilities` is already sorted by severity.
  for (const vulnerability of report.vulnerabilities) {
    if (items.length >= limit) break;
    if (listed.has(vulnerability.id)) continue;
    items.push({
      id: `open:${vulnerability.id}`,
      cwe: vulnerability.cwe,
      category: vulnerability.owaspName,
      mitreId: vulnerability.mitreId,
      location: location(vulnerability.file, vulnerability.line),
      severity: vulnerability.severity,
      status: "open",
    });
  }

  return items.slice(0, limit);
}
