/** Outcome of validating a single field: the normalized value or a stable error suffix. */
export type FieldOutcome<T, E extends string> = { ok: true; value: T } | { ok: false; error: E };

export type TextError = "invalid" | "tooLong";

/** Counts user-perceived characters as code points, so emoji count as one. */
function lengthOf(text: string): number {
  return Array.from(text).length;
}

/** Optional text: trimmed, blank or missing becomes null, longer than `maxLength` is rejected. */
export function parseOptionalText(raw: unknown, maxLength: number): FieldOutcome<string | null, TextError> {
  if (raw === undefined || raw === null) return { ok: true, value: null };
  if (typeof raw !== "string") return { ok: false, error: "invalid" };
  const text = raw.trim();
  if (lengthOf(text) > maxLength) return { ok: false, error: "tooLong" };
  return { ok: true, value: text === "" ? null : text };
}

/** Required text: same rules as {@link parseOptionalText}, but blank or missing is rejected. */
export function parseRequiredText(raw: unknown, maxLength: number): FieldOutcome<string, TextError | "required"> {
  const outcome = parseOptionalText(raw, maxLength);
  if (!outcome.ok) return outcome;
  if (outcome.value === null) return { ok: false, error: "required" };
  return { ok: true, value: outcome.value };
}
