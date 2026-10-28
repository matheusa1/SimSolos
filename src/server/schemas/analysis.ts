import { z } from "zod";
import { ptBR } from "@/i18n/pt-BR";
import { bounds, enumField, numberField, optionalNumberField } from "./fields";
import { limeProductParamsSchema, phosphorusSourceParamsSchema, potassiumSourceParamsSchema } from "./products";

const messages = ptBR.validation;

export const TEXTURE_SUM_LIMIT_PERCENT = 100;
export const potassiumUnits = ["cmolc/dm3", "mg/dm3"] as const;

const calciumMagnesiumFields = ["calcium", "magnesium", "calciumPlusMagnesium"] as const;

/**
 * Cross-field checks run even when other fields failed. Failed fields arrive as an aborted marker
 * (not `undefined`), so "given" means "not undefined" and numeric rules only use actual numbers.
 */
const numberOrNull = (value: unknown): number | null => (typeof value === "number" ? value : null);

export const analysisInputSchema = z
  .object({
    sandPercent: numberField(bounds.percent),
    siltPercent: numberField(bounds.percent),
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
  })
  .superRefine(
    (input, ctx) => {
      const missing = calciumMagnesiumFields.filter((field) => input[field] === undefined);
      if (missing.length > 1) {
        for (const field of missing) {
          ctx.addIssue({ code: "custom", path: [field], message: messages.calciumMagnesiumTwoOfThree });
        }
      }

      const sand = numberOrNull(input.sandPercent);
      const silt = numberOrNull(input.siltPercent);
      if (sand !== null && silt !== null && sand + silt > TEXTURE_SUM_LIMIT_PERCENT) {
        ctx.addIssue({ code: "custom", path: ["siltPercent"], message: messages.textureSumExceeded });
      }
    },
    { when: () => true },
  );

export type AnalysisInput = z.output<typeof analysisInputSchema>;

/** Targets are optional: when absent the orchestrator applies the documented default for the clay band. */
export const correctionConfigSchema = z.object({
  lime: limeProductParamsSchema,
  phosphorus: phosphorusSourceParamsSchema.extend({ targetMgDm3: optionalNumberField(bounds.positive) }),
  potassium: potassiumSourceParamsSchema.extend({
    targetSaturationPercent: numberField({ min: 0, minInclusive: false, max: 100, maxInclusive: false }),
  }),
});

export type CorrectionConfig = z.output<typeof correctionConfigSchema>;
