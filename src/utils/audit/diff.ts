export interface SplitDiff {
  /** Code before the patch: context lines + removed lines. */
  before: string;
  /** Code after the patch: context lines + added lines. */
  after: string;
}

/**
 * Split a unified diff (as produced by the LLM remediator) into a "before" and
 * an "after" listing for side-by-side display.
 *
 * Returns `null` when the text contains no added/removed line, i.e. when it is
 * not a usable diff.
 */
export function splitUnifiedDiff(patch: string): SplitDiff | null {
  const lines = patch.split(/\r?\n/);
  const before: string[] = [];
  const after: string[] = [];
  let changes = 0;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];

    // File header pair. Checked as a pair so that a removed line whose content
    // starts with "-- " (a SQL comment, say) is not mistaken for a header.
    if (line.startsWith("--- ") && lines[index + 1]?.startsWith("+++ ")) {
      index += 1;
      continue;
    }
    if (
      line.startsWith("diff ") ||
      line.startsWith("index ") ||
      line.startsWith("@@") ||
      line.startsWith("\\ ")
    ) {
      continue;
    }

    if (line.startsWith("-")) {
      before.push(line.slice(1));
      changes += 1;
    } else if (line.startsWith("+")) {
      after.push(line.slice(1));
      changes += 1;
    } else {
      // Context line. LLMs often omit the single leading space: accept both.
      const content = line.startsWith(" ") ? line.slice(1) : line;
      before.push(content);
      after.push(content);
    }
  }

  if (changes === 0) return null;
  return { before: before.join("\n").trim(), after: after.join("\n").trim() };
}

export type DiffLineKind = "added" | "removed" | "hunk" | "meta" | "context";

/** Classify one line of a unified diff, for syntax colouring. */
export function classifyDiffLine(
  line: string,
  nextLine?: string,
): DiffLineKind {
  if (line.startsWith("--- ") && nextLine?.startsWith("+++ ")) return "meta";
  if (line.startsWith("+++ ")) return "meta";
  if (line.startsWith("diff ") || line.startsWith("index ")) return "meta";
  if (line.startsWith("@@")) return "hunk";
  if (line.startsWith("-")) return "removed";
  if (line.startsWith("+")) return "added";
  return "context";
}
