/**
 * View-model of an audit report as the dashboard consumes it.
 *
 * The backend payload (FastAPI → MongoDB document) is untrusted and loosely
 * shaped; `normalizeReport` converts it into these strict types so UI
 * components never have to defend against missing or malformed fields.
 */

/** Backend `FindingSeverity`: CRITICAL | HIGH | MEDIUM | LOW | INFO. */
export type Severity = "critical" | "high" | "medium" | "low" | "info";

export const SEVERITIES: readonly Severity[] = [
  "critical",
  "high",
  "medium",
  "low",
  "info",
];

/** Backend `FindingSource`: which engine produced the finding. */
export type FindingSource = "static" | "dynamic" | "ml";

/** Backend `StepOutcome`. */
export type StepStatus = "ok" | "partial" | "skipped" | "timeout" | "failed";

export interface PipelineStep {
  name: string;
  status: StepStatus;
  durationMs: number;
  findingsCount: number;
  error: string | null;
}

export interface ShapFeature {
  label: string;
  shapValue: number;
  /** true when this feature raises the true-positive probability. */
  raisesRisk: boolean;
}

/** Non-destructive ML triage (Random Forest + SHAP) attached to a finding. */
export interface MlTriage {
  /** Estimated probability that the finding is a true positive, 0–1. */
  probability: number | null;
  /** Backend priority label (French, as produced by the prioritizer). */
  label: string | null;
  rank: number | null;
  criticalProtected: boolean;
  summary: string | null;
  topFeatures: ShapFeature[];
}

export interface MlModelInfo {
  name: string | null;
  version: string | null;
  algorithm: string | null;
  trainedAt: string | null;
  precision: number | null;
  recall: number | null;
  f1: number | null;
}

export type RiskLevel = "critical" | "high" | "moderate" | "low" | "unknown";

export type RemediationStatus = "generated" | "failed";

export interface Remediation {
  status: RemediationStatus;
  /** LLM explanation of the flaw and of the fix. */
  explanation: string;
  /** Unified diff proposed by the LLM (empty when generation failed). */
  patch: string;
  /** How to validate that the fix works. */
  validation: string;
}

export interface Vulnerability {
  /** Backend finding `id` (schema 2.0), else `cwe|file|line`. */
  id: string;
  /** Short title or rule id (schema 2.0). */
  title: string | null;
  /** Backend explanation / scanner message. */
  message: string | null;
  cwe: string;
  severity: Severity;
  file: string;
  line: string;
  owaspId: string | null;
  owaspName: string | null;
  mitreId: string | null;
  mitreName: string | null;
  mitreTactic: string | null;
  /** Score penalty applied by the backend scorer, when known. */
  baseScore: number | null;
  /** Engine that produced it (schema 2.0; `null` on 1.0 reports). */
  source: FindingSource | null;
  tool: string | null;
  toolVersion: string | null;
  /** Scanner confidence, 0–1. */
  confidence: number | null;
  /** SAST/DAST correlation status label from the backend (French). */
  detectionStatus: string | null;
  dynamicallyVerified: boolean;
  /** DAST phase: passive baseline or active scan. */
  scanPhase: "baseline" | "active" | null;
  ml: MlTriage | null;
  remediation: Remediation | null;
}

/** Light reference to a flaw, as listed in the before/after comparison. */
export interface FlawRef {
  cwe: string;
  file: string;
  line: string;
  severity: Severity;
  mitreId: string | null;
}

export interface Evolution {
  previousScore: number;
  currentScore: number;
  /** currentScore − previousScore (positive = security improved). */
  delta: number;
  eliminated: FlawRef[];
  introduced: FlawRef[];
}

export interface AuditReport {
  repoName: string;
  repoUrl: string;
  commitSha: string;
  parentSha: string | null;
  /** Global security score, 0–100. */
  score: number;
  riskLevel: RiskLevel;
  totalFindings: number;
  counts: Record<Severity, number>;
  /** `null` for the first audit of a repository (nothing to compare with). */
  evolution: Evolution | null;
  vulnerabilities: Vulnerability[];
  /** ISO timestamp of the audit, when the backend provides it. */
  createdAt: string | null;
  /** "2.0" for current reports, "1.0" for legacy ones. */
  schemaVersion: string;
  /** Pipeline steps (clone, engines, ML, correlation, remediation). */
  steps: PipelineStep[];
  engineVersions: Record<string, string>;
  ruleHashes: Record<string, string>;
  mlModel: MlModelInfo | null;
  /** Report exactly as returned by the backend, for export. */
  raw: Record<string, unknown>;
}
