import { interpretationRules, sanitizeOverrides, type InterpretationOverrides } from "@/reference-data";

/** Versioned so a future format change can ignore older data instead of misreading it. */
export const OVERRIDES_STORAGE_KEY = "solopr.interpretation-overrides.v1";

export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function parseJson(text: string | null): unknown {
  if (text === null) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Applicable overrides found in storage; corrupted, blocked or missing storage reads as "no customization". */
export function readOverrides(storage: StorageLike | null): InterpretationOverrides {
  try {
    return sanitizeOverrides(interpretationRules, parseJson(storage?.getItem(OVERRIDES_STORAGE_KEY) ?? null));
  } catch {
    return {};
  }
}

/** Best effort: a blocked storage keeps the customization for this page only. */
export function writeOverrides(storage: StorageLike | null, overrides: InterpretationOverrides): void {
  try {
    if (Object.keys(overrides).length === 0) storage?.removeItem(OVERRIDES_STORAGE_KEY);
    else storage?.setItem(OVERRIDES_STORAGE_KEY, JSON.stringify(overrides));
  } catch {
    // Storage unavailable (private mode, quota, blocked site data): keep the in-memory state.
  }
}
