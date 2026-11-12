import type { z } from "zod";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate, unitDecimalPlaces } from "@/lib/format";
import { boundLimitsOf, sameBounds, upperBoundsOf, type InterpretationRule } from "@/reference-data";
import { numberField } from "@/server/schemas/fields";
import type { RuleDraft } from "./draft";

const texts = ptBR.references.editor;

/** `errors` is aligned with the draft values; null marks a valid field. */
export type RuleDraftOutcome =
  | { kind: "save"; bounds: number[] }
  | { kind: "restore" }
  | { kind: "invalid"; errors: (string | null)[] };

type FieldResult = { value: number | null; error: string | null };

function decimalsOf(text: string): number {
  return text.trim().replace(",", ".").split(".")[1]?.length ?? 0;
}

function decimalsError(places: number | null): string {
  if (places === 0) return texts.integerOnly;
  if (places === 1) return texts.maxDecimalsOne;
  return fillTemplate(texts.maxDecimalsMany, { places: places ?? 0 });
}

function parseField(schema: z.ZodType<number>, text: string, places: number | null): FieldResult {
  const parsed = schema.safeParse(text);
  if (!parsed.success) return { value: null, error: parsed.error.issues[0]?.message ?? ptBR.validation.invalidInput };
  if (places !== null && decimalsOf(text) > places) return { value: null, error: decimalsError(places) };
  return { value: parsed.data, error: null };
}

function withAscendingErrors(fields: FieldResult[]): (string | null)[] {
  return fields.map((field, index) => {
    const previous = fields[index - 1]?.value;
    if (field.error !== null || previous == null || field.value === null) return field.error;
    return field.value > previous ? null : texts.notAscending;
  });
}

/** Validates the draft against the default rule limits; equal-to-default bounds mean "restore". */
export function submitRuleDraft(defaultRule: InterpretationRule, draft: RuleDraft): RuleDraftOutcome {
  const schema = numberField(boundLimitsOf(defaultRule));
  const places = unitDecimalPlaces(defaultRule.unit);
  const fields = draft.values.map((text) => parseField(schema, text, places));
  const errors = withAscendingErrors(fields);
  if (errors.some((error) => error !== null)) return { kind: "invalid", errors };
  const bounds = fields.map((field) => field.value ?? Number.NaN);
  return sameBounds(bounds, upperBoundsOf(defaultRule)) ? { kind: "restore" } : { kind: "save", bounds };
}
