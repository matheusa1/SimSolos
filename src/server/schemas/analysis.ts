import { z } from "zod";
import { clayBandOf } from "@/agronomy/classification";
import { ptBR } from "@/i18n/pt-BR";
import type { ClayBandKey } from "@/reference-data";
import { bounds, enumField, numberField, optionalNumberField } from "./fields";
import { limeProductParamsSchema, phosphorusSourceParamsSchema, potassiumSourceParamsSchema } from "./products";

const messages = ptBR.validation;

/** Clay + sand + silt may exceed 100 by rounding in the lab report, up to this limit. */
export const TEXTURE_SUM_LIMIT_PERCENT = 100.5;

/** The clay band follows from the clay content; the bands cover 0–100% without gaps. */
function clayBandFromPercent(clayPercent: number): ClayBandKey {
  const band = clayBandOf(clayPercent);
  if (band === null) throw new Error(`No clay band for ${clayPercent}%`);
  return band;
}

export const potassiumUnits = ["cmolc/dm3", "mg/dm3"] as const;

const calciumMagnesiumFields = ["calcium", "magnesium", "calciumPlusMagnesium"] as const;

/**
 * Cross-field checks run even when other fields failed. Failed fields arrive as an aborted marker
 * (not `undefined`), so "given" means "not undefined" and numeric rules only use actual numbers.
 */
const numberOrNull = (value: unknown): number | null => (typeof value === "number" ? value : null);

/** One schema per report field, so a single value can be checked against the same bounds. */
export const analysisFieldSchemas = {
  clayPercent: numberField(bounds.percent),
  sandPercent: optionalNumberField(bounds.percent),
  siltPercent: optionalNumberField(bounds.percent),
  phosphorus: numberField(bounds.nonNegative),
  carbon: numberField(bounds.nonNegative),
  phCaCl2: numberField({ ...bounds.positive, max: 14 }),
  aluminum: numberField(bounds.nonNegative),
  potentialAcidity: numberField(bounds.nonNegative),
  calcium: optionalNumberField(bounds.nonNegative),
  magnesium: optionalNumberField(bounds.nonNegative),
  calciumPlusMagnesium: optionalNumberField(bounds.nonNegative),
  potassium: numberField(bounds.nonNegative),
  potassiumUnit: enumField(potassiumUnits),
  targetBaseSaturation: numberField(bounds.positivePercent),
};

export const analysisInputSchema = z
  .object(analysisFieldSchemas)
  .superRefine(
    (input, ctx) => {
      const missing = calciumMagnesiumFields.filter((field) => input[field] === undefined);
      if (missing.length > 1) {
        for (const field of missing) {
          ctx.addIssue({ code: "custom", path: [field], message: messages.calciumMagnesiumTwoOfThree });
        }
      }

      const clay = numberOrNull(input.clayPercent);
      const sand = numberOrNull(input.sandPercent);
      const silt = numberOrNull(input.siltPercent);
      if (clay !== null && sand !== null && silt !== null && clay + sand + silt > TEXTURE_SUM_LIMIT_PERCENT) {
        ctx.addIssue({ code: "custom", path: ["sandPercent"], message: messages.textureSumExceeded });
      }
    },
    { when: () => true },
  )
  .transform((input) => ({ ...input, clayBand: clayBandFromPercent(input.clayPercent) }));

export type AnalysisInput = z.output<typeof analysisInputSchema>;

/** Targets are optional: when absent the orchestrator applies the documented default for the clay band. */
export const correctionConfigSchema = z.object({
  lime: limeProductParamsSchema,
  phosphorus: phosphorusSourceParamsSchema.extend({ targetMgDm3: optionalNumberField(bounds.positive) }),
  potassium: potassiumSourceParamsSchema.extend({ targetCmolcDm3: optionalNumberField(bounds.positive) }),
});

export type CorrectionConfig = z.output<typeof correctionConfigSchema>;

/**
 * Optional property the analysis is linked to (CA16); absent or null links none. Only the type is
 * checked here: a malformed, missing or foreign id is refused by the ownership check when saving (CA11).
 */
export const linkedPropertyIdSchema = z
  .string()
  .nullish()
  .transform((id) => id ?? null);
