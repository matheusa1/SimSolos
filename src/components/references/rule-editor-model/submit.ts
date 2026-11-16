import type { z } from "zod";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import {
  boundDecimalsOf,
  boundLimitsOf,
  findBoundsIssues,
  sameBounds,
  upperBoundsOf,
  type BoundsIssueKind,
  type InterpretationRule,
} from "@/reference-data";
import { numberField } from "@/server/schemas/fields";
import type { RuleDraft } from "./draft";

const texts = ptBR.references.editor;

/** `errors` is aligned with the draft values; null marks a valid field. */
export type RuleDraftOutcome =
  | { kind: "save"; bounds: number[] }
  | { kind: "restore" }
  | { kind: "invalid"; errors: (string | null)[] };

type FieldResult = { value: number; error: null } | { value: null; error: string };

function decimalsError(decimals: number): string {
  if (decimals === 0) return texts.integerOnly;
  if (decimals === 1) return texts.maxDecimalsOne;
  return fillTemplate(texts.maxDecimalsMany, { places: decimals });
}

/** Text-level check (blank, not a number, out of range) with the specific pt-BR message of each case. */
function parseField(schema: z.ZodType<number>, text: string): FieldResult {
  const parsed = schema.safeParse(text);
  if (parsed.success) return { value: parsed.data, error: null };
  return { value: null, error: parsed.error.issues[0]?.message ?? ptBR.validation.invalidInput };
}

/** The remaining rules come from the same domain check the server runs. */
function issueErrors(rule: InterpretationRule, bounds: number[]): (string | null)[] {
  const messages: Partial<Record<BoundsIssueKind, string>> = {
    tooManyDecimals: decimalsError(boundDecimalsOf(rule)),
    notAscending: texts.notAscending,
  };
  const errors: (string | null)[] = bounds.map(() => null);
  for (const issue of findBoundsIssues(rule, bounds)) {
    if (issue.index !== null) errors[issue.index] = messages[issue.kind] ?? ptBR.validation.invalidInput;
  }
  return errors;
}

/** Validates the draft against the default rule; equal-to-default bounds mean "restore". */
export function submitRuleDraft(defaultRule: InterpretationRule, draft: RuleDraft): RuleDraftOutcome {
  const schema = numberField(boundLimitsOf(defaultRule));
  const fields = draft.values.map((text) => parseField(schema, text));
  if (fields.some((field) => field.error !== null)) return { kind: "invalid", errors: fields.map((field) => field.error) };
  const bounds = fields.map((field) => field.value ?? Number.NaN);
  const errors = issueErrors(defaultRule, bounds);
  if (errors.some((error) => error !== null)) return { kind: "invalid", errors };
  return sameBounds(bounds, upperBoundsOf(defaultRule)) ? { kind: "restore" } : { kind: "save", bounds };
}
