import { analysisInputSchema, correctionConfigSchema } from "@/server/schemas/analysis";
import { parseInterpretationOverrides } from "@/server/schemas/interpretation-overrides";
import { parseInput } from "@/server/schemas/parse";
import { normalizeSampleLabel } from "./fields";
import type { HistoryEntry } from "./types";

/** The same untrusted values given to `interpretAnalysis`, plus the CSV sample identification. */
export type RawHistoryEntry = { input: unknown; config: unknown; overrides?: unknown; sampleLabel?: unknown };

/**
 * Validates an interpretation for the history with the same rules as `interpretAnalysis`.
 * Returns null when anything is invalid, so a failed interpretation is never saved (CA10).
 */
export function parseHistoryEntry(raw: RawHistoryEntry): HistoryEntry | null {
  const input = parseInput(analysisInputSchema, raw.input);
  const config = parseInput(correctionConfigSchema, raw.config);
  const overrides = parseInterpretationOverrides(raw.overrides);
  const sampleLabel = normalizeSampleLabel(raw.sampleLabel);
  if (!input.ok || !config.ok || !overrides.ok || !sampleLabel.ok) return null;
  return { input: input.data, config: config.data, overrides: overrides.data, sampleLabel: sampleLabel.value };
}
