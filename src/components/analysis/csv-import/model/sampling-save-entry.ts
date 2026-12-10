import type { SamplingDocument, SamplingEntry } from "@/server/sampling/types";

/** Kept under the Server Action body limit (4 MB in next.config.ts), leaving room for the request framing. */
export const MAX_SAVE_BYTES = 4_000_000;

export const isTooLarge = (payload: SamplingDocument) => new TextEncoder().encode(JSON.stringify(payload)).length > MAX_SAVE_BYTES;

/** An entry not saved yet takes the newer document whole, keeping its key and file name (CA07). */
export function withDocument(entry: SamplingEntry, document: SamplingDocument): SamplingEntry {
  return { clientKey: entry.clientKey, fileName: entry.fileName, ...document };
}
