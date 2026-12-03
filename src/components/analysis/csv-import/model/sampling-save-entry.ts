import type { SamplingEntry, SamplingPlacement } from "@/server/sampling/types";

/** Kept under the Server Action body limit (4 MB in next.config.ts), leaving room for the request framing. */
export const MAX_SAVE_BYTES = 4_000_000;

export const isTooLarge = (entry: SamplingEntry) => new TextEncoder().encode(JSON.stringify(entry)).length > MAX_SAVE_BYTES;

/** An entry not saved yet takes the newer link and positions itself. */
export function withPlacement(entry: SamplingEntry, { propertyId, locations }: SamplingPlacement): SamplingEntry {
  const samples = entry.samples.map((sample, i) => ({ ...sample, location: locations[i] ?? null }));
  return { ...entry, propertyId, samples };
}
