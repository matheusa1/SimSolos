import { z } from "zod";
import { clayBandOf } from "@/agronomy/classification";
import { ptBR } from "@/i18n/pt-BR";
import { clayBands, type ClayBandKey } from "@/reference-data";
import { bounds, enumField, numberField, optionalNumberField } from "./fields";
import { limeProductParamsSchema, phosphorusSourceParamsSchema, potassiumSourceParamsSchema } from "./products";

const messages = ptBR.validation;

/** Clay + sand + silt may exceed 100 by rounding in the lab report, up to this limit. */
export const TEXTURE_SUM_LIMIT_PERCENT = 100.5;

const clayBandKeys = clayBands.map((band) => band.key) as [ClayBandKey, ...ClayBandKey[]];
export const potassiumUnits = ["cmolc/dm3", "mg/dm3"] as const;

const calciumMagnesiumFields = ["calcium", "magnesium", "calciumPlusMagnesium"] as const;

/**
 * Cross-field checks run even when other fields failed. Failed fields arrive as an aborted marker
 * (not `undefined`), so "given" means "not undefined" and numeric rules only use actual numbers.
 */
const numberOrNull = (value: unknown): number | null => (typeof value === "number" ? value : null);

export const analysisInputSchema = z
  .object({
    clayBand: enumField(clayBandKeys, { requiredMessage: messages.clayBandRequired }),
    clayPercent: optionalNumberField(bounds.percent),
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
  })
  .superRefine(
    (input, ctx) => {
      const missing = calciumMagnesiumFields.filter((field) => input[field] === undefined);
      if (missing.length > 1) {
        for (const field of missing) {
          ctx.addIssue({ code: "custom", path: [field], message: messages.calciumMagnesiumTwoOfThree });
        }
      }

      const clay = numberOrNull(input.clayPercent);
      if (clay !== null && clayBandKeys.includes(input.clayBand) && clayBandOf(clay) !== input.clayBand) {
        ctx.addIssue({ code: "custom", path: ["clayPercent"], message: messages.clayOutOfBand });
      }

      const sand = numberOrNull(input.sandPercent);
      const silt = numberOrNull(input.siltPercent);
      if (clay !== null && sand !== null && silt !== null && clay + sand + silt > TEXTURE_SUM_LIMIT_PERCENT) {
        ctx.addIssue({ code: "custom", path: ["sandPercent"], message: messages.textureSumExceeded });
      }
    },
    { when: () => true },
  );

export type AnalysisInput = z.output<typeof analysisInputSchema>;

/** Targets are optional: when absent the orchestrator applies the documented default for the clay band. */
export const correctionConfigSchema = z.object({
  lime: limeProductParamsSchema,
  phosphorus: phosphorusSourceParamsSchema.extend({ targetMgDm3: optionalNumberField(bounds.positive) }),
  potassium: potassiumSourceParamsSchema.extend({ targetCmolcDm3: optionalNumberField(bounds.positive) }),
});

export type CorrectionConfig = z.output<typeof correctionConfigSchema>;
