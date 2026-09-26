"use client";

import React, { useState } from "react";

type DiffFile = {
  id: string;
  name: string;
  beforeScore: number;
  afterScore: number;
  beforeCode: string;
  afterCode: string;
};

const diffFiles: DiffFile[] = [
  {
    id: "diff-1",
    name: "src/controllers/auth.ts (SQL Injection Fix)",
    beforeScore: 68,
    afterScore: 92,
    beforeCode: `// BEFORE: Vulnerable raw SQL string concatenation
export async function loginHandler(req: Request, res: Response) {
  const { email, password } = req.body;
  
  // VULNERABLE: Direct string interpolation allows SQL injection
  const query = "SELECT * FROM users WHERE email = '" + email + "' AND password = '" + password + "'";
  const user = await db.raw(query);
  
  return res.json({ token: generateToken(user) });
}`,
    afterCode: `// AFTER: Remediated parameterized query with bcrypt hashing
export async function loginHandler(req: Request, res: Response) {
  const { email, password } = req.body;
  
  // SECURE: Parameterized bindings prevent SQL injection
  const user = await db("users").where({ email }).first();
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  
  return res.json({ token: generateToken(user) });
}`,
  },
  {
    id: "diff-2",
    name: "src/components/AvatarUpload.tsx (XSS Sanitization)",
    beforeScore: 74,
    afterScore: 88,
    beforeCode: `// BEFORE: Direct un-sanitized SVG injection
export function AvatarUpload({ svgData }: { svgData: string }) {
  return (
    <div className="avatar-preview">
      {/* VULNERABLE to XSS scripts embedded inside SVG tags */}
      <div dangerouslySetInnerHTML={{ __html: svgData }} />
    </div>
  );
}`,
    afterCode: `// AFTER: DOMPurify SVG sanitization
import DOMPurify from "dompurify";

export function AvatarUpload({ svgData }: { svgData: string }) {
  const cleanSvg = DOMPurify.sanitize(svgData, { USE_PROFILES: { svg: true } });
  
  return (
    <div className="avatar-preview">
      {/* SECURE: Strips all malicious script tags */}
      <div dangerouslySetInnerHTML={{ __html: cleanSvg }} />
    </div>
  );
}`,
  },
];

export function SecurityDiffViewer() {
  const [selectedDiff, setSelectedDiff] = useState<DiffFile>(diffFiles[0]);

  return (
    <div className="space-y-6">
      {/* Header Select */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/3">
        <div>
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
            Security Diff Comparison
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Compare codebase posture score before and after applying patch fixes
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedDiff.id}
            onChange={(e) => {
              const item = diffFiles.find((d) => d.id === e.target.value);
              if (item) setSelectedDiff(item);
            }}
            className="rounded-xl border border-gray-300 bg-gray-50 px-4 py-2 text-xs font-medium text-gray-700 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
          >
            {diffFiles.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Score Impact Banner */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-error-200 bg-error-50/50 p-4 dark:border-error-500/20 dark:bg-error-500/5">
          <span className="text-xs font-medium text-error-600 dark:text-error-400">
            Before Patch Score
          </span>
          <h4 className="mt-1 text-2xl font-bold text-error-700 dark:text-error-400">
            {selectedDiff.beforeScore} / 100
          </h4>
        </div>

        <div className="rounded-2xl border border-success-200 bg-success-50/50 p-4 dark:border-success-500/20 dark:bg-success-500/5">
          <span className="text-xs font-medium text-success-600 dark:text-success-400">
            After Patch Score
          </span>
          <h4 className="mt-1 text-2xl font-bold text-success-700 dark:text-success-400">
            {selectedDiff.afterScore} / 100
          </h4>
        </div>

        <div className="rounded-2xl border border-brand-200 bg-brand-50/50 p-4 dark:border-brand-500/20 dark:bg-brand-500/5 flex flex-col justify-center">
          <span className="text-xs font-medium text-brand-600 dark:text-brand-400">
            Security Improvement Delta
          </span>
          <h4 className="mt-1 text-2xl font-bold text-brand-700 dark:text-brand-400">
            +{selectedDiff.afterScore - selectedDiff.beforeScore} pts (Risk Mitigated)
          </h4>
        </div>
      </div>

      {/* Code Diff Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Vulnerable Before */}
        <div className="rounded-2xl border border-error-200 bg-gray-900 p-4 text-xs font-mono text-gray-200 overflow-x-auto dark:border-error-500/30">
          <div className="flex items-center justify-between border-b border-gray-800 pb-3 mb-3">
            <span className="font-semibold text-error-400">
              VULNERABLE (Original Code)
            </span>
            <span className="text-3xs bg-error-500/20 text-error-400 px-2 py-0.5 rounded">
              High Risk
            </span>
          </div>
          <pre className="leading-relaxed">{selectedDiff.beforeCode}</pre>
        </div>

        {/* Remediated After */}
        <div className="rounded-2xl border border-success-200 bg-gray-900 p-4 text-xs font-mono text-gray-200 overflow-x-auto dark:border-success-500/30">
          <div className="flex items-center justify-between border-b border-gray-800 pb-3 mb-3">
            <span className="font-semibold text-success-400">
              REMEDIATED (Patched Code)
            </span>
            <span className="text-3xs bg-success-500/20 text-success-400 px-2 py-0.5 rounded">
              Verified Compliant
            </span>
          </div>
          <pre className="leading-relaxed">{selectedDiff.afterCode}</pre>
        </div>
      </div>
    </div>
  );
}
