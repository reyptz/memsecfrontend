/**
 * Derived analytics for the command-center views. Pure functions over the
 * normalized report: nothing here invents data, everything is computed from
 * the backend's findings.
 */

import type { AuditReport, Severity, Vulnerability } from "./types";

export const SEVERITY_WEIGHT: Record<Severity, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
  info: 0,
};

export function worstSeverity(items: Vulnerability[]): Severity | null {
  let worst: Severity | null = null;
  for (const item of items) {
    if (worst === null || SEVERITY_WEIGHT[item.severity] > SEVERITY_WEIGHT[worst]) worst = item.severity;
  }
  return worst;
}

/* ----------------------------- MITRE ATT&CK ------------------------------ */

/** ATT&CK Enterprise tactics, in kill-chain order. */
export const ATTACK_TACTICS = [
  { id: "TA0043", key: "reconnaissance" },
  { id: "TA0042", key: "resourceDevelopment" },
  { id: "TA0001", key: "initialAccess" },
  { id: "TA0002", key: "execution" },
  { id: "TA0003", key: "persistence" },
  { id: "TA0004", key: "privilegeEscalation" },
  { id: "TA0005", key: "defenseEvasion" },
  { id: "TA0006", key: "credentialAccess" },
  { id: "TA0007", key: "discovery" },
  { id: "TA0008", key: "lateralMovement" },
  { id: "TA0009", key: "collection" },
  { id: "TA0011", key: "commandAndControl" },
  { id: "TA0010", key: "exfiltration" },
  { id: "TA0040", key: "impact" },
] as const;

export type TacticKey = (typeof ATTACK_TACTICS)[number]["key"];

/**
 * Technique → tactics, from the ATT&CK Enterprise matrix. The backend mapping
 * (core/rules/owasp_mitre_mapping.yaml) uses these techniques but does not
 * store the tactic, so it is derived here. Unknown techniques are still listed,
 * under "unmapped".
 */
const TECHNIQUE_TACTICS: Record<string, TacticKey[]> = {
  T1190: ["initialAccess"],
  T1133: ["initialAccess", "persistence"],
  T1195: ["initialAccess"],
  T1078: ["initialAccess", "persistence", "privilegeEscalation", "defenseEvasion"],
  T1552: ["credentialAccess"],
  T1555: ["credentialAccess"],
  T1110: ["credentialAccess"],
  T1059: ["execution"],
  T1203: ["execution"],
  T1068: ["privilegeEscalation"],
  T1070: ["defenseEvasion"],
  T1562: ["defenseEvasion"],
  T1083: ["discovery"],
  T1005: ["collection"],
  T1530: ["collection"],
  T1041: ["exfiltration"],
  T1499: ["impact"],
  T1498: ["impact"],
  T1485: ["impact"],
};

export interface TechniqueCell {
  id: string;
  name: string | null;
  count: number;
  worst: Severity;
}

export interface TacticColumn {
  key: TacticKey;
  id: string;
  techniques: TechniqueCell[];
  count: number;
}

export function buildAttackChain(report: AuditReport): { tactics: TacticColumn[]; unmapped: TechniqueCell[] } {
  const byTechnique = new Map<string, Vulnerability[]>();
  for (const v of report.vulnerabilities) {
    if (!v.mitreId) continue;
    const id = v.mitreId.split(/[\s.]/)[0].toUpperCase();
    byTechnique.set(id, [...(byTechnique.get(id) ?? []), v]);
  }

  const cell = (id: string, items: Vulnerability[]): TechniqueCell => ({
    id,
    name: items.find((v) => v.mitreName)?.mitreName ?? null,
    count: items.length,
    worst: worstSeverity(items) ?? "info",
  });

  const tactics: TacticColumn[] = ATTACK_TACTICS.map((t) => ({ ...t, techniques: [], count: 0 }));
  const unmapped: TechniqueCell[] = [];
  for (const [id, items] of byTechnique) {
    const keys = TECHNIQUE_TACTICS[id];
    if (!keys) {
      unmapped.push(cell(id, items));
      continue;
    }
    for (const key of keys) {
      const column = tactics.find((t) => t.key === key)!;
      column.techniques.push(cell(id, items));
      column.count += items.length;
    }
  }
  for (const column of tactics) column.techniques.sort((a, b) => b.count - a.count);
  return { tactics, unmapped };
}

/* ---------------------------- OWASP Top 10 ------------------------------- */

export const OWASP_TOP10 = ["A01", "A02", "A03", "A04", "A05", "A06", "A07", "A08", "A09", "A10"] as const;

export interface OwaspCell {
  id: (typeof OWASP_TOP10)[number];
  count: number;
  worst: Severity | null;
}

/** OWASP Top 10:2021 coverage, plus the count of findings outside it (API Top 10, unmapped). */
export function buildOwaspGrid(report: AuditReport): { cells: OwaspCell[]; other: number } {
  const groups = new Map<string, Vulnerability[]>();
  let other = 0;
  for (const v of report.vulnerabilities) {
    const match = v.owaspId?.match(/^A(\d{2})(?::2021)?$/i) ?? v.owaspId?.match(/^A(\d{2}):/i);
    const id = match ? `A${match[1]}` : null;
    if (id && (OWASP_TOP10 as readonly string[]).includes(id)) {
      groups.set(id, [...(groups.get(id) ?? []), v]);
    } else {
      other += 1;
    }
  }
  return {
    cells: OWASP_TOP10.map((id) => {
      const items = groups.get(id) ?? [];
      return { id, count: items.length, worst: worstSeverity(items) };
    }),
    other,
  };
}

/* ------------------------------- Hotspots -------------------------------- */

export interface Hotspot {
  file: string;
  count: number;
  worst: Severity;
  /** Sum of severity weights: what to fix first. */
  weight: number;
}

export function buildHotspots(report: AuditReport, limit = 6): Hotspot[] {
  const byFile = new Map<string, Vulnerability[]>();
  for (const v of report.vulnerabilities) byFile.set(v.file, [...(byFile.get(v.file) ?? []), v]);
  return [...byFile.entries()]
    .map(([file, items]) => ({
      file,
      count: items.length,
      worst: worstSeverity(items) ?? "info",
      weight: items.reduce((sum, v) => sum + SEVERITY_WEIGHT[v.severity], 0),
    }))
    .sort((a, b) => b.weight - a.weight || b.count - a.count)
    .slice(0, limit);
}

/* ------------------------------ ML triage -------------------------------- */

/** Backend priority codes (engines/ml/prioritizer.py PRIORITY_*). */
export const ML_LABELS = ["haute_priorité", "critique_conservée", "à_vérifier", "faux_positif_probable"] as const;
export type MlLabel = (typeof ML_LABELS)[number];

export function buildMlTriage(report: AuditReport) {
  const scored = report.vulnerabilities.filter((v) => v.ml?.probability !== null && v.ml !== null);
  const byLabel = Object.fromEntries(ML_LABELS.map((l) => [l, 0])) as Record<MlLabel, number>;
  for (const v of scored) {
    const label = v.ml?.label as MlLabel | undefined;
    if (label && label in byLabel) byLabel[label] += 1;
  }
  return { scored, byLabel };
}

/* ------------------------------- Coverage -------------------------------- */

/**
 * Which analysis engines (static_*, dynamic) actually completed. The backend
 * still computes a score when they fail, so a 100/100 can mean "nothing was
 * analysed": the UI must say so.
 */
export function buildCoverage(report: AuditReport) {
  const engines = report.steps.filter((s) => s.name === "static" || s.name.startsWith("static_") || s.name === "dynamic");
  const completed = engines.filter((s) => s.status === "ok" || s.status === "partial");
  const degraded = engines.filter((s) => s.status !== "ok");
  return {
    known: engines.length > 0,
    total: engines.length,
    completed: completed.length,
    degraded,
    /**
     * The main static analysis (Semgrep, step "static") did not complete and the
     * audit produced no finding: the score reflects missing analysis, not safety.
     */
    meaningless: report.totalFindings === 0 && engines.some((s) => s.name === "static" && s.status !== "ok"),
  };
}

/* --------------------------- Attack surface split ------------------------ */

export function buildSourceSplit(report: AuditReport) {
  const split = { static: 0, dynamic: 0, ml: 0, unknown: 0, verified: 0 };
  for (const v of report.vulnerabilities) {
    split[v.source ?? "unknown"] += 1;
    if (v.dynamicallyVerified) split.verified += 1;
  }
  return split;
}
