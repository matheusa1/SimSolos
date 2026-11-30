export const SAMPLE_LABEL_MAX_LENGTH = 200;
export const ANALYSIS_NAME_MAX_LENGTH = 100;

export type Normalized<T> = { ok: true; value: T } | { ok: false };

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Optional text: trimmed, blank becomes null; anything not a string or too long is rejected. */
function optionalText(raw: unknown, maxLength: number): Normalized<string | null> {
  if (raw === undefined || raw === null) return { ok: true, value: null };
  if (typeof raw !== "string") return { ok: false };
  const value = raw.trim();
  if (value.length > maxLength) return { ok: false };
  return { ok: true, value: value === "" ? null : value };
}

/** Identification of the CSV sample, part of what makes two analyses the same (CA11). */
export function normalizeSampleLabel(raw: unknown): Normalized<string | null> {
  return optionalText(raw, SAMPLE_LABEL_MAX_LENGTH);
}

/** Name given by the user; erasing it (blank) removes the name (CA16). */
export function normalizeAnalysisName(raw: unknown): Normalized<string | null> {
  return optionalText(raw, ANALYSIS_NAME_MAX_LENGTH);
}

/** Malformed ids never reach the database, so they answer like any missing item (CA18). */
export function isAnalysisId(raw: unknown): raw is string {
  return typeof raw === "string" && UUID_PATTERN.test(raw);
}
