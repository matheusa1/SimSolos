import { sanitizeSavedMappings, type SavedMapping } from "./saved-mappings";

/** Versioned so a future format change can ignore older data instead of misreading it. Only mappings are stored, never report data. */
export const SAVED_MAPPINGS_STORAGE_KEY = "solopr.csv-mappings.v1";

export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function parseJson(text: string | null): unknown {
  if (text === null) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Saved mappings found in storage; corrupted, blocked or missing storage reads as an empty list. */
export function readSavedMappings(storage: StorageLike | null): SavedMapping[] {
  try {
    return sanitizeSavedMappings(parseJson(storage?.getItem(SAVED_MAPPINGS_STORAGE_KEY) ?? null));
  } catch {
    return [];
  }
}

/** Best effort: a blocked storage keeps the mappings for this page only. */
export function writeSavedMappings(storage: StorageLike | null, mappings: readonly SavedMapping[]): void {
  try {
    if (mappings.length === 0) storage?.removeItem(SAVED_MAPPINGS_STORAGE_KEY);
    else storage?.setItem(SAVED_MAPPINGS_STORAGE_KEY, JSON.stringify(mappings));
  } catch {
    // Storage unavailable (private mode, quota, blocked site data): keep the in-memory state.
  }
}
