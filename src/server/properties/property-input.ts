import { isRecord } from "./polygon-structure";
import { parsePolygon, type GeoJsonPolygon, type PolygonError } from "./polygon-validation";
import { parseOptionalText, parseRequiredText, type FieldOutcome, type TextError } from "./text-fields";

export type { GeoJsonPolygon, Position } from "./polygon-validation";

export const PROPERTY_NAME_MAX_LENGTH = 120;
export const PROPERTY_MUNICIPALITY_MAX_LENGTH = 120;
export const PROPERTY_NOTES_MAX_LENGTH = 2000;

export type PropertyInput = {
  name: string;
  municipality: string | null;
  notes: string | null;
  polygon: GeoJsonPolygon;
};

type Field = keyof PropertyInput;

/** Stable error codes ("<field>.<reason>"); user-facing texts are resolved elsewhere. "name.duplicate" comes from the repository. */
export type PropertyInputErrorCode =
  | "input.invalid"
  | `name.${TextError | "required" | "duplicate"}`
  | `municipality.${TextError}`
  | `notes.${TextError}`
  | `polygon.${PolygonError}`;

/** Error codes keyed by field; the root (non-object input) is "". */
export type PropertyFieldErrors = Partial<Record<Field | "", PropertyInputErrorCode[]>>;

export type PropertyInputResult = { ok: true; data: PropertyInput } | { ok: false; fieldErrors: PropertyFieldErrors };

type FieldOutcomes = { [K in Field]: FieldOutcome<PropertyInput[K], string> };

function parseFields(raw: Record<string, unknown>): FieldOutcomes {
  return {
    name: parseRequiredText(raw.name, PROPERTY_NAME_MAX_LENGTH),
    municipality: parseOptionalText(raw.municipality, PROPERTY_MUNICIPALITY_MAX_LENGTH),
    notes: parseOptionalText(raw.notes, PROPERTY_NOTES_MAX_LENGTH),
    polygon: parsePolygon(raw.polygon),
  };
}

/** Prefixes each failed field's reason with the field name ("name" + "required" -> "name.required"). */
function collectErrors(outcomes: FieldOutcomes): PropertyFieldErrors {
  const fieldErrors: PropertyFieldErrors = {};
  for (const field of Object.keys(outcomes) as Field[]) {
    const outcome = outcomes[field];
    if (!outcome.ok) fieldErrors[field] = [`${field}.${outcome.error}` as PropertyInputErrorCode];
  }
  return fieldErrors;
}

/** Validates the untrusted input for creating a property. Name uniqueness is checked by the repository. */
export function parsePropertyInput(raw: unknown): PropertyInputResult {
  if (!isRecord(raw)) return { ok: false, fieldErrors: { "": ["input.invalid"] } };
  const outcomes = parseFields(raw);
  const { name, municipality, notes, polygon } = outcomes;
  if (name.ok && municipality.ok && notes.ok && polygon.ok) {
    return { ok: true, data: { name: name.value, municipality: municipality.value, notes: notes.value, polygon: polygon.value } };
  }
  return { ok: false, fieldErrors: collectErrors(outcomes) };
}
