import { z } from "zod";
import { ptBR } from "@/i18n/pt-BR";
import {
  findBoundsIssues,
  interpretationRules,
  isEditableRule,
  type InterpretationOverrides,
} from "@/reference-data";
import type { ParseResult } from "./parse";

const FIELD = "interpretationOverrides";

const overridesShape = z.record(z.string(), z.array(z.number()));

function isApplicable(overrides: InterpretationOverrides): boolean {
  return Object.entries(overrides).every(([ruleId, bounds]) => {
    const rule = interpretationRules.find((candidate) => candidate.id === ruleId);
    return rule !== undefined && isEditableRule(rule) && findBoundsIssues(rule, bounds).length === 0;
  });
}

/**
 * Validates the customized interpretation bounds sent by the browser. Missing means "use the defaults";
 * anything not applicable is rejected as a whole, so a soil is never classified with invalid bounds.
 */
export function parseInterpretationOverrides(raw: unknown): ParseResult<InterpretationOverrides> {
  if (raw === undefined || raw === null) return { ok: true, data: {} };
  const parsed = overridesShape.safeParse(raw);
  if (parsed.success && isApplicable(parsed.data)) return { ok: true, data: parsed.data };
  return { ok: false, fieldErrors: { [FIELD]: [ptBR.validation.invalidInterpretationOverrides] } };
}
