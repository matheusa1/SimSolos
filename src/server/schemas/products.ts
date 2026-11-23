import { z } from "zod";
import { ptBR } from "@/i18n/pt-BR";
import { findProduct, type ProductKind } from "@/reference-data";
import { bounds, isBlank, numberField, optionalNumberField } from "./fields";

const messages = ptBR.validation;

/** Product id that must exist in the reference catalog for the given kind. */
export function productIdField(kind: ProductKind) {
  return z.unknown().transform((raw, ctx): string => {
    if (isBlank(raw)) {
      ctx.addIssue({ code: "custom", message: messages.required });
      return z.NEVER;
    }
    if (typeof raw !== "string" || !findProduct(kind, raw)) {
      ctx.addIssue({ code: "custom", message: messages.unknownProduct });
      return z.NEVER;
    }
    return raw;
  });
}

/** Optional purchase price (R$/t) of a product; blank means no price. */
const pricePerTonField = () => optionalNumberField(bounds.positive);

export const limeProductParamsSchema = z.object({
  productId: productIdField("lime"),
  prnt: numberField({ ...bounds.positive, max: 200 }),
  caoPercent: numberField(bounds.percent),
  mgoPercent: numberField(bounds.percent),
  pricePerTon: pricePerTonField(),
});

export const gypsumProductParamsSchema = z.object({
  productId: productIdField("gypsum"),
  calciumPercent: numberField(bounds.positivePercent),
  sulfurPercent: numberField(bounds.percent),
  pricePerTon: pricePerTonField(),
});

export const phosphorusSourceParamsSchema = z.object({
  productId: productIdField("phosphorus"),
  p2o5Percent: numberField(bounds.positivePercent),
  efficiencyPercent: numberField(bounds.positivePercent),
  pricePerTon: pricePerTonField(),
});

export const potassiumSourceParamsSchema = z.object({
  productId: productIdField("potassium"),
  k2oPercent: numberField(bounds.positivePercent),
  efficiencyPercent: numberField(bounds.positivePercent),
  pricePerTon: pricePerTonField(),
});

export type LimeProductParams = z.output<typeof limeProductParamsSchema>;
export type GypsumProductParams = z.output<typeof gypsumProductParamsSchema>;
export type PhosphorusSourceParams = z.output<typeof phosphorusSourceParamsSchema>;
export type PotassiumSourceParams = z.output<typeof potassiumSourceParamsSchema>;
