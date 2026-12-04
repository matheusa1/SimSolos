import { createHash } from "node:crypto";
import { boundColumns, correctionColumns, reportColumns } from "./columns";
import type { HistoryEntry } from "./types";

/** Bump when the canonical form changes; old hashes then simply stop matching. */
const CANONICAL_FORM = "analysis-content-v1";

function sortedEntries(columns: Record<string, unknown>): Array<[string, unknown]> {
  return Object.entries(columns).sort(([a], [b]) => (a < b ? -1 : 1));
}

/**
 * Identity of an analysis for deduplication (CA11): exactly the saved columns (report, correction,
 * bounds) plus the sample label, from validated numbers, so "4,0" and "4" match and null ≠ 0.
 */
export function contentHash({ input, config, overrides, sampleLabel }: HistoryEntry): string {
  const canonical = [
    CANONICAL_FORM,
    sortedEntries(reportColumns(input)),
    sortedEntries(correctionColumns(config)),
    boundColumns(overrides).map(({ ruleId, position, upperBound }) => [ruleId, position, upperBound]),
    sampleLabel,
  ];
  return createHash("sha256").update(JSON.stringify(canonical)).digest("hex");
}
