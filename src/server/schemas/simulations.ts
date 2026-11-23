import { z } from "zod";
import { DEFAULT_GYPSUM_METHOD, gypsumMethods, type GypsumMethod } from "@/reference-data";
import { ptBR } from "@/i18n/pt-BR";
import { potassiumUnits } from "./analysis";
import { bounds, enumField, isBlank, numberField, optionalNumberField } from "./fields";
import { fillTemplate } from "./messages";
import {
  gypsumProductParamsSchema,
  limeProductParamsSchema,
  phosphorusSourceParamsSchema,
  potassiumSourceParamsSchema,
} from "./products";

const messages = ptBR.validation;

export const MIN_SIMULATION_PRODUCTS = 1;
export const MAX_SIMULATION_PRODUCTS = 6;

const depthCm = numberField(bounds.positivePercent);

/** List of compared products: bounded size and no product repeated. */
function productListField<Item extends z.ZodType<{ productId: string }>>(item: Item) {
  return z
    .unknown()
    .transform((raw, ctx): unknown[] => {
      if (!Array.isArray(raw) || raw.length < MIN_SIMULATION_PRODUCTS) {
        const message = fillTemplate(messages.productsRequired, { min: MIN_SIMULATION_PRODUCTS });
        ctx.addIssue({ code: "custom", message });
        return z.NEVER;
      }
      if (raw.length > MAX_SIMULATION_PRODUCTS) {
        const message = fillTemplate(messages.productsTooMany, { max: MAX_SIMULATION_PRODUCTS });
        ctx.addIssue({ code: "custom", message });
        return z.NEVER;
      }
      return raw;
    })
    .pipe(
      z.array(item).superRefine(
        (list, ctx) => {
          const seen = new Set<string>();
          list.forEach(({ productId }, index) => {
            if (typeof productId !== "string") return;
            if (seen.has(productId)) {
              ctx.addIssue({ code: "custom", path: [index, "productId"], message: messages.productsDuplicated });
            }
            seen.add(productId);
          });
        },
        { when: () => true },
      ),
    );
}

export const phosphorusSimulationSchema = z.object({
  current: numberField(bounds.nonNegative),
  target: numberField(bounds.positive),
  depthCm,
  products: productListField(phosphorusSourceParamsSchema),
});

/** `target` is in cmolc/dm³; `current` is in `potassiumUnit`. */
export const potassiumSimulationSchema = z.object({
  current: numberField(bounds.nonNegative),
  potassiumUnit: enumField(potassiumUnits),
  target: numberField(bounds.positive),
  depthCm,
  products: productListField(potassiumSourceParamsSchema),
});

export const limingSimulationSchema = z.object({
  baseSaturation: numberField(bounds.percent),
  targetBaseSaturation: numberField(bounds.positivePercent),
  potentialCec: numberField(bounds.positive),
  depthCm,
  products: productListField(limeProductParamsSchema),
});

/** Blank method falls back to the default one. */
const gypsumMethodField = z
  .unknown()
  .optional()
  .transform((raw) => (isBlank(raw) ? DEFAULT_GYPSUM_METHOD : raw))
  .pipe(enumField(gypsumMethods));

const CLAY_METHODS: readonly GypsumMethod[] = ["clay50", "clay60"];
const CEC_FIELDS = ["subsoilCalcium", "subsoilMagnesium", "subsoilPotassium", "subsoilAluminum"] as const;

/** Clay is required only by the clay methods; the four CEC cations only by the calcium saturation method. */
export const gypsumSimulationSchema = z
  .object({
    method: gypsumMethodField,
    clayPercent: optionalNumberField(bounds.positivePercent),
    subsoilCalcium: optionalNumberField(bounds.nonNegative),
    subsoilMagnesium: optionalNumberField(bounds.nonNegative),
    subsoilPotassium: optionalNumberField(bounds.nonNegative),
    subsoilAluminum: optionalNumberField(bounds.nonNegative),
    subsoilAluminumSaturation: optionalNumberField(bounds.percent),
    products: productListField(gypsumProductParamsSchema),
  })
  .superRefine(
    (input, ctx) => {
      const missing = CLAY_METHODS.includes(input.method)
        ? (["clayPercent"] as const).filter((name) => input[name] === undefined)
        : CEC_FIELDS.filter((name) => input[name] === undefined);
      for (const name of missing) ctx.addIssue({ code: "custom", path: [name], message: messages.required });
    },
    { when: () => true },
  );

export type PhosphorusSimulationInput = z.output<typeof phosphorusSimulationSchema>;
export type PotassiumSimulationInput = z.output<typeof potassiumSimulationSchema>;
export type LimingSimulationInput = z.output<typeof limingSimulationSchema>;
export type GypsumSimulationInput = z.output<typeof gypsumSimulationSchema>;
