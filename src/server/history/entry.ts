import { interpretationRules, sanitizeOverrides } from "@/reference-data";
import { analysisInputSchema, correctionConfigSchema, linkedPropertyIdSchema } from "@/server/schemas/analysis";
import { parseInterpretationOverrides } from "@/server/schemas/interpretation-overrides";
import { parseInput } from "@/server/schemas/parse";
import { normalizeSampleLabel } from "./fields";
import { parseLocation } from "./location";
import type { HistoryEntry } from "./types";

/** The same untrusted values given to `interpretAnalysis`, plus the CSV sample identification, the linked property and the plot position. */
export type RawHistoryEntry = {
  input: unknown;
  config: unknown;
  overrides?: unknown;
  sampleLabel?: unknown;
  propertyId?: unknown;
  location?: unknown;
};

/**
 * Validates an interpretation for the history with the same rules as `interpretAnalysis`.
 * Returns null when anything is invalid, so a failed interpretation is never saved (CA10).
 * Bounds equal to the default ones are no customization, so they hash like `{}` (CA11).
 */
export function parseHistoryEntry(raw: RawHistoryEntry): HistoryEntry | null {
  const input = parseInput(analysisInputSchema, raw.input);
  const config = parseInput(correctionConfigSchema, raw.config);
  const overrides = parseInterpretationOverrides(raw.overrides);
  const sampleLabel = normalizeSampleLabel(raw.sampleLabel);
  const propertyId = linkedPropertyIdSchema.safeParse(raw.propertyId);
  const location = parseLocation(raw.location);
  if (!input.ok || !config.ok || !overrides.ok || !sampleLabel.ok || !propertyId.success || !location.ok) return null;
  const applicable = sanitizeOverrides(interpretationRules, overrides.data);
  return {
    input: input.data,
    config: config.data,
    overrides: applicable,
    sampleLabel: sampleLabel.value,
    propertyId: propertyId.data,
    location: location.location,
  };
}
