import "server-only";

/** Server-side paths and credentials embedded in URLs never reach the browser. */
export function forBrowser(report: Record<string, unknown>): Record<string, unknown> {
  const { summary_path: _summaryPath, owner_id: _ownerId, ...rest } = report;
  void _summaryPath;
  void _ownerId;
  return {
    ...rest,
    repo_url: typeof rest.repo_url === "string" ? rest.repo_url.replace(/\/\/[^/@\s]*@/, "//") : rest.repo_url,
  };
}
