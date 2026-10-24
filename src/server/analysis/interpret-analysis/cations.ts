import { resolveCalciumMagnesium, type CalciumMagnesium } from "@/agronomy/conversions";
import type { CalculationStep } from "@/agronomy/types";
import { ptBR } from "@/i18n/pt-BR";
import { parameters } from "@/reference-data";
import type { AnalysisInput } from "@/server/schemas/analysis";
import { fillTemplate } from "@/server/schemas/messages";
import type { FieldErrors } from "@/server/schemas/parse";

/** Rounds away floating point noise before showing a number inside a message. */
const forMessage = (value: number): number => Math.round(value * 100) / 100;

type CalciumMagnesiumOutcome =
  | { ok: true; value: CalciumMagnesium; steps: CalculationStep[] }
  | { ok: false; errors: FieldErrors };

export function resolveCations(input: AnalysisInput): CalciumMagnesiumOutcome {
  const resolution = resolveCalciumMagnesium(input, parameters.calciumMagnesiumTolerance.cmolcDm3);
  if (resolution.ok) return resolution;
  if (resolution.reason === "inconsistent") {
    const message = fillTemplate(ptBR.validation.calciumMagnesiumInconsistent, {
      informed: forMessage(resolution.informedSum),
      computed: forMessage(resolution.computedSum),
      tolerance: forMessage(resolution.tolerance),
    });
    return { ok: false, errors: { calciumPlusMagnesium: [message] } };
  }
  // Unreachable after schema validation; mapped defensively.
  const errors: FieldErrors = {};
  for (const field of resolution.missing) errors[field] = [ptBR.validation.calciumMagnesiumTwoOfThree];
  return { ok: false, errors };
}
