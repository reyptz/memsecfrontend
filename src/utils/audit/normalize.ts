import {
  SEVERITIES,
  type AuditReport,
  type Evolution,
  type FindingSource,
  type FlawRef,
  type MlModelInfo,
  type MlTriage,
  type PipelineStep,
  type Remediation,
  type RiskLevel,
  type Severity,
  type ShapFeature,
  type StepStatus,
  type Vulnerability,
} from "./types";

/*
 * Converts `GET /api/reports/latest` / webhook reports into the view-model.
 * Follows the backend contract (core/models.py, docs/ARCHITECTURE_ONE_PAGER.md):
 * schema 2.0 is strictly additive over 1.0, so every 1.0 field is still read and
 * every 2.0 field is optional.
 */

/* ------------------------------------------------------------------ */
/* Defensive readers: the payload comes from the network, trust nothing */
/* ------------------------------------------------------------------ */

type UnknownRecord = Record<string, unknown>;

function asRecord(value: unknown): UnknownRecord | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as UnknownRecord)
    : null;
}

function asString(value: unknown): string | null {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed === "" ? null : trimmed;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  return null;
}

function asNumber(value: unknown): number | null {
  const parsed =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim() !== ""
        ? Number(value)
        : Number.NaN;
  return Number.isFinite(parsed) ? parsed : null;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function asStringMap(value: unknown): Record<string, string> {
  const record = asRecord(value);
  if (!record) return {};
  const out: Record<string, string> = {};
  for (const [key, raw] of Object.entries(record)) {
    const text = asString(raw);
    if (text) out[key] = text;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Field normalizers                                                   */
/* ------------------------------------------------------------------ */

/** Backend label for an unmapped CWE / OWASP / MITRE value. */
export const UNCLASSIFIED = "non classée";

/** `null` for the backend's "non classée" placeholder (and its legacy variants). */
function mapped(value: unknown): string | null {
  const text = asString(value);
  if (!text) return null;
  return ["non classée", "unmapped", "unknown", "none", "null"].includes(text.toLowerCase()) ? null : text;
}

/**
 * Same normalisation as the backend `Finding` validator: ERROR → HIGH,
 * WARNING → MEDIUM, anything unknown → MEDIUM.
 */
export function toSeverity(value: unknown): Severity {
  const label = typeof value === "string" ? value.trim().toLowerCase() : "";
  if ((SEVERITIES as readonly string[]).includes(label)) return label as Severity;
  if (label === "error") return "high";
  return "medium";
}

/**
 * The backend scorer labels the risk level in French ("Critique", "Élevé",
 * "Modéré", "Faible"). Match it accent-insensitively and expose a neutral key.
 */
export function toRiskLevel(value: unknown): RiskLevel {
  const label =
    typeof value === "string"
      ? value
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .trim()
          .toLowerCase()
      : "";
  switch (label) {
    case "critique":
      return "critical";
    case "eleve":
      return "high";
    case "modere":
      return "moderate";
    case "faible":
      return "low";
    default:
      return "unknown";
  }
}

function toSource(value: unknown): FindingSource | null {
  return value === "static" || value === "dynamic" || value === "ml" ? value : null;
}

function toStepStatus(value: unknown): StepStatus | null {
  return value === "ok" || value === "partial" || value === "skipped" || value === "timeout" || value === "failed"
    ? value
    : null;
}

/**
 * Static findings carry the absolute path of the temporary clone the scanner
 * ran in (e.g. `C:\Users\…\Temp\devsecops-audit-ab12\src\app.py`). Keep only the
 * path inside the repository. Dynamic findings carry a URL: kept as is.
 */
const TEMP_WORKSPACE_PREFIX = /^.*devsecops-audit-[^\\/]+[\\/]/i;

export function cleanPath(value: unknown): string {
  const raw = asString(value) ?? "unknown";
  if (/^https?:\/\//i.test(raw)) return raw;
  return raw.replace(TEMP_WORKSPACE_PREFIX, "").replace(/\\/g, "/");
}

/** `https://token@github.com/org/repo.git` → `org/repo`, never leaking credentials. */
export function parseRepository(value: unknown): { name: string; url: string } {
  const withoutCredentials = (asString(value) ?? "").replace(/\/\/[^/@\s]*@/, "//");
  let name = withoutCredentials;
  try {
    name = new URL(withoutCredentials).pathname.replace(/^\/+|\/+$/g, "").replace(/\.git$/i, "");
  } catch {
    name = withoutCredentials.replace(/^[a-z]+:\/\//i, "").replace(/\.git$/i, "");
  }
  return { name: name || "unknown", url: withoutCredentials };
}

/** LLMs sometimes wrap a diff in a Markdown fence: remove it. */
export function stripCodeFence(value: string): string {
  return value
    .replace(/^\s*```[a-zA-Z]*[ \t]*\r?\n/, "")
    .replace(/\r?\n[ \t]*```\s*$/, "")
    .trim();
}

function toRemediation(value: unknown): Remediation | null {
  const item = asRecord(value);
  if (!item) return null;

  const status = item.status === "failed" ? "failed" : "generated";
  if (status === "failed") {
    // The backend fills a placeholder diff and a French error label: the UI
    // shows its own localized "generation failed" text instead.
    return { status, explanation: "", patch: "", validation: "" };
  }

  const body = asRecord(item.remediation);
  // When the LLM call fails, the backend stores FALLBACK_REMEDIATION
  // (remediation/remediator.py) but still marks the entry "generated":
  // explanation "Erreur API LLM" and a placeholder diff on `a/error`.
  const proposed = asString(body?.proposed_fix) ?? "";
  if (asString(body?.explanation) === "Erreur API LLM" || /^---\s+a\/error\b/m.test(proposed)) {
    return { status: "failed", explanation: "", patch: "", validation: "" };
  }
  return {
    status,
    explanation: asString(body?.explanation) ?? "",
    patch: stripCodeFence(asString(body?.proposed_fix) ?? ""),
    validation: asString(body?.validation_instructions) ?? "",
  };
}

export function flawKey(cwe: string, file: string, line: string): string {
  return `${cwe}|${file}|${line}`;
}

function toShapFeature(value: unknown): ShapFeature | null {
  const item = asRecord(value);
  const shapValue = asNumber(item?.shap_value);
  if (!item || shapValue === null) return null;
  return {
    label: asString(item.label) ?? asString(item.feature) ?? "?",
    shapValue,
    raisesRisk: shapValue >= 0,
  };
}

function toMlTriage(item: UnknownRecord): MlTriage | null {
  const probability = asNumber(item.ml_true_positive_probability);
  const label = asString(item.ml_priority_label);
  if (probability === null && label === null) return null;
  const explanation = asRecord(item.ml_explanation);
  return {
    probability,
    label,
    rank: asNumber(item.ml_priority_rank),
    criticalProtected: item.ml_critical_protected === true,
    summary: asString(explanation?.summary),
    topFeatures: asArray(explanation?.top_features)
      .map(toShapFeature)
      .filter((f): f is ShapFeature => f !== null),
  };
}

function toVulnerability(value: unknown): Vulnerability | null {
  const item = asRecord(value);
  if (!item) return null;

  const cwe = asString(item.cwe) ?? UNCLASSIFIED;
  // 2.0 writes both `file_path` and `path`; 1.0 only `path`.
  const file = cleanPath(item.file_path ?? item.path);
  const line = asString(item.line) ?? "";
  const phase = item.scan_phase === "baseline" || item.scan_phase === "active" ? item.scan_phase : null;

  return {
    id: asString(item.id) ?? flawKey(cwe, file, line),
    title: asString(item.title),
    message: asString(item.explanation) ?? asString(item.message),
    cwe,
    severity: toSeverity(item.severity),
    file,
    line,
    owaspId: mapped(item.owasp_id),
    owaspName: mapped(item.owasp_name),
    mitreId: mapped(item.mitre_technique_id),
    mitreName: mapped(item.mitre_technique_name),
    mitreTactic: mapped(item.mitre_tactic),
    baseScore: asNumber(item.base_score),
    source: toSource(item.source),
    tool: asString(item.tool),
    toolVersion: mapped(item.tool_version),
    confidence: asNumber(item.confidence),
    detectionStatus: asString(item.detection_status),
    dynamicallyVerified: item.dynamically_verified === true,
    scanPhase: phase,
    ml: toMlTriage(item),
    remediation: null,
  };
}

const SEVERITY_RANK: Record<Severity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
  info: 4,
};

/**
 * Merge the two lists the backend stores:
 * - `findings` holds every flaw;
 * - `remediations` holds `{finding, remediation, status}` for the flaws the
 *   LLM was asked about (same finding object, so same `id` in 2.0).
 */
function buildVulnerabilities(findings: unknown[], remediations: unknown[]): Vulnerability[] {
  const byId = new Map<string, Vulnerability>();
  const byKey = new Map<string, Vulnerability>();

  for (const raw of findings) {
    const vulnerability = toVulnerability(raw);
    if (!vulnerability) continue;
    byId.set(vulnerability.id, vulnerability);
    byKey.set(flawKey(vulnerability.cwe, vulnerability.file, vulnerability.line), vulnerability);
  }

  for (const raw of remediations) {
    const entry = asRecord(raw);
    if (!entry) continue;
    const enriched = toVulnerability(entry.finding);
    if (!enriched) continue;

    const existing =
      byId.get(enriched.id) ?? byKey.get(flawKey(enriched.cwe, enriched.file, enriched.line));
    if (existing) {
      existing.owaspId ??= enriched.owaspId;
      existing.owaspName ??= enriched.owaspName;
      existing.mitreId ??= enriched.mitreId;
      existing.mitreName ??= enriched.mitreName;
      existing.mitreTactic ??= enriched.mitreTactic;
      existing.baseScore ??= enriched.baseScore;
      existing.remediation = toRemediation(entry);
    } else {
      enriched.remediation = toRemediation(entry);
      byId.set(enriched.id, enriched);
    }
  }

  // Severity first; within a severity, the backend ML rank when present
  // (the ML never demotes a CRITICAL, it only reorders).
  return [...byId.values()].sort(
    (a, b) =>
      SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] ||
      (a.ml?.rank ?? Number.MAX_SAFE_INTEGER) - (b.ml?.rank ?? Number.MAX_SAFE_INTEGER) ||
      a.file.localeCompare(b.file) ||
      a.line.localeCompare(b.line, undefined, { numeric: true }),
  );
}

function toFlawRef(value: unknown): FlawRef | null {
  const item = asRecord(value);
  if (!item) return null;
  return {
    cwe: asString(item.cwe) ?? UNCLASSIFIED,
    file: cleanPath(item.path ?? item.file_path),
    line: asString(item.line) ?? "",
    severity: toSeverity(item.severity),
    mitreId: mapped(item.mitre_technique_id),
  };
}

function toFlawRefs(value: unknown): FlawRef[] {
  return asArray(value)
    .map(toFlawRef)
    .filter((flaw): flaw is FlawRef => flaw !== null);
}

function toEvolution(value: unknown): Evolution | null {
  const item = asRecord(value);
  if (!item) return null;

  const previousScore = asNumber(item.previous_score);
  const currentScore = asNumber(item.current_score);
  if (previousScore === null || currentScore === null) return null;

  return {
    previousScore,
    currentScore,
    delta: asNumber(item.score_evolution) ?? currentScore - previousScore,
    eliminated: toFlawRefs(item.flaws_eliminated),
    introduced: toFlawRefs(item.new_flaws_introduced),
  };
}

/** Pipeline order of the backend steps; unknown steps follow, in payload order. */
const STEP_ORDER = [
  "clone",
  "static",
  "static_bandit",
  "static_secrets",
  "static_pip_audit",
  "static_npm_audit",
  "dynamic",
  "ml",
  "ml_prioritization",
  "correlation",
  "remediation",
];

function toSteps(value: unknown): PipelineStep[] {
  const record = asRecord(value);
  if (!record) return [];
  const steps: PipelineStep[] = [];
  for (const [name, raw] of Object.entries(record)) {
    const step = asRecord(raw);
    const status = toStepStatus(step?.status);
    if (!step || !status) continue;
    steps.push({
      name,
      status,
      durationMs: asNumber(step.duration_ms) ?? 0,
      findingsCount: asNumber(step.findings_count) ?? 0,
      error: asString(step.error),
    });
  }
  const rank = (name: string) => {
    const index = STEP_ORDER.indexOf(name);
    return index === -1 ? STEP_ORDER.length : index;
  };
  return steps.sort((a, b) => rank(a.name) - rank(b.name));
}

function toMlModel(value: unknown): MlModelInfo | null {
  const record = asRecord(value);
  if (!record || Object.keys(record).length === 0) return null;
  const metrics = asRecord(record.metrics) ?? asRecord(record.compact_metrics) ?? record;
  return {
    name: asString(record.model_name),
    version: asString(record.model_version),
    algorithm: asString(record.algorithm),
    trainedAt: asString(record.trained_at),
    precision: asNumber(metrics.precision),
    recall: asNumber(metrics.recall),
    f1: asNumber(metrics.f1),
  };
}

function toIsoDate(value: unknown): string | null {
  const raw = asString(value);
  if (!raw) return null;
  return Number.isNaN(Date.parse(raw)) ? null : raw;
}

function emptyCounts(): Record<Severity, number> {
  return { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
}

function countBySeverity(vulnerabilities: Vulnerability[]): Record<Severity, number> {
  const counts = emptyCounts();
  for (const vulnerability of vulnerabilities) counts[vulnerability.severity] += 1;
  return counts;
}

/**
 * Convert a backend audit report into an `AuditReport`.
 * Throws when the payload is not recognisable as an audit report at all.
 */
export function normalizeReport(raw: unknown): AuditReport {
  const report = asRecord(raw);
  const score = asNumber(report?.global_score);
  if (!report || score === null) {
    throw new Error("invalid_report");
  }

  const vulnerabilities = buildVulnerabilities(asArray(report.findings), asArray(report.remediations));

  // Prefer counts computed from the list so the chart, the KPI cards and the
  // table can never disagree; fall back to the backend aggregates otherwise.
  let counts = countBySeverity(vulnerabilities);
  let totalFindings = vulnerabilities.length;
  if (totalFindings === 0) {
    const backendCounts = asRecord(report.vulnerability_counts);
    counts = emptyCounts();
    for (const severity of SEVERITIES) {
      counts[severity] = asNumber(backendCounts?.[severity.toUpperCase()]) ?? 0;
    }
    totalFindings =
      asNumber(report.total_findings) ?? Object.values(counts).reduce((sum, n) => sum + n, 0);
  }

  const repository = parseRepository(report.repo_url);

  return {
    repoName: repository.name,
    repoUrl: repository.url,
    commitSha: asString(report.commit_sha) ?? "",
    parentSha: asString(report.parent_sha),
    score: Math.max(0, Math.min(100, score)),
    riskLevel: toRiskLevel(report.risk_level),
    totalFindings,
    counts,
    evolution: toEvolution(report.evolution),
    vulnerabilities,
    createdAt: toIsoDate(report.created_at),
    schemaVersion: asString(report.schema_version) ?? "1.0",
    steps: toSteps(report.steps),
    engineVersions: asStringMap(report.engine_versions),
    ruleHashes: asStringMap(report.rule_hashes),
    mlModel: toMlModel(report.ml_model_metadata),
    raw: report,
  };
}
