import { SEVERITY_WEIGHT } from "./insights";
import { flawKey } from "./normalize";
import type { AuditReport, Severity, Vulnerability } from "./types";

/**
 * Before/after comparison of two audits of the same repository, keyed like the
 * backend StateComparator (CWE + file + line) so both views agree. Finding ids
 * are not used: they differ between schema 1.0 and 2.0 reports.
 */
export interface AuditDiff {
  scoreDelta: number;
  introduced: Vulnerability[];
  fixed: Vulnerability[];
  persisting: Vulnerability[];
  severityDelta: Record<Severity, number>;
}

const key = (v: Vulnerability) => flawKey(v.cwe, v.file, v.line);
const bySeverity = (a: Vulnerability, b: Vulnerability) => SEVERITY_WEIGHT[b.severity] - SEVERITY_WEIGHT[a.severity];

export function compareAudits(base: AuditReport, target: AuditReport): AuditDiff {
  const before = new Map(base.vulnerabilities.map((v) => [key(v), v]));
  const after = new Map(target.vulnerabilities.map((v) => [key(v), v]));

  const introduced = target.vulnerabilities.filter((v) => !before.has(key(v))).sort(bySeverity);
  const fixed = base.vulnerabilities.filter((v) => !after.has(key(v))).sort(bySeverity);
  const persisting = target.vulnerabilities.filter((v) => before.has(key(v))).sort(bySeverity);

  const severityDelta = { critical: 0, high: 0, medium: 0, low: 0, info: 0 } as Record<Severity, number>;
  for (const severity of Object.keys(severityDelta) as Severity[]) {
    severityDelta[severity] = target.counts[severity] - base.counts[severity];
  }

  return { scoreDelta: target.score - base.score, introduced, fixed, persisting, severityDelta };
}
