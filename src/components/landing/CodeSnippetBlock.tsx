"use client";

import { CopyIcon } from "@/icons";
import React, { useState } from "react";

export function CodeSnippetBlock() {
  const [copied, setCopied] = useState(false);
  const snippet = `npx @sec-audit/cli scan --repo https://github.com/acme/api --output json`;

  const handleCopy = () => {
    navigator.clipboard.writeText(snippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
          Start Auditing in Seconds
        </h2>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 sm:text-base">
          Run automated vulnerability scans directly from your terminal or CI/CD pipeline.
        </p>
      </div>

      <div className="relative rounded-2xl border border-gray-800 bg-gray-950 p-4 sm:p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-800 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-red-500/80 inline-block" />
            <span className="h-3 w-3 rounded-full bg-yellow-500/80 inline-block" />
            <span className="h-3 w-3 rounded-full bg-green-500/80 inline-block" />
            <span className="ms-2 text-xs font-mono text-gray-400">bash — terminal</span>
          </div>

          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 rounded-lg border border-gray-700 bg-gray-800 px-3 py-1.5 text-xs font-medium text-gray-300 hover:bg-gray-700 hover:text-white transition"
          >
            <CopyIcon className="h-4 w-4" />
            {copied ? "Copied!" : "Copy Command"}
          </button>
        </div>

        <div className="font-mono text-xs sm:text-sm text-brand-400 overflow-x-auto py-2">
          <span className="text-gray-500">$ </span>
          {snippet}
        </div>
      </div>
    </section>
  );
}
