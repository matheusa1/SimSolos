import { ptBR } from "@/i18n/pt-BR";
import { products } from "@/reference-data";
import type { SelectOption } from "../analysis-form-model";

const { common } = ptBR;
const texts = ptBR.analysis.config;
const units = common.units;

export const CONFIG_SECTIONS = ["lime", "phosphorus", "potassium"] as const;

export type ConfigSection = (typeof CONFIG_SECTIONS)[number];

/** Values of one section ("productId" plus its parameters), kept as typed. */
export type SectionValues = Record<string, string>;

export type CorrectionConfigValues = Record<ConfigSection, SectionValues>;

export type ConfigParamSpec = {
  name: string;
  label: string;
  unit: string;
  hint?: string;
  required: boolean;
  /** Catalog parameters are refilled when the product changes; targets are not. */
  fromCatalog: boolean;
};

export const PRODUCT_ID_FIELD = "productId";

const percent = units.percent;

export const PARAM_SPECS: Record<ConfigSection, readonly ConfigParamSpec[]> = {
  lime: [
    { name: "prnt", label: texts.fields.prnt, unit: percent, required: true, fromCatalog: true },
    { name: "caoPercent", label: texts.fields.caoPercent, unit: percent, required: true, fromCatalog: true },
    { name: "mgoPercent", label: texts.fields.mgoPercent, unit: percent, required: true, fromCatalog: true },
  ],
  phosphorus: [
    { name: "p2o5Percent", label: texts.fields.p2o5Percent, unit: percent, required: true, fromCatalog: true },
    {
      name: "efficiencyPercent",
      label: texts.fields.phosphorusEfficiencyPercent,
      unit: percent,
      required: true,
      fromCatalog: true,
    },
    {
      name: "targetMgDm3",
      label: texts.fields.targetMgDm3,
      unit: units["mg/dm3"],
      hint: texts.fields.targetHint,
      required: false,
      fromCatalog: false,
    },
  ],
  potassium: [
    { name: "k2oPercent", label: texts.fields.k2oPercent, unit: percent, required: true, fromCatalog: true },
    {
      name: "efficiencyPercent",
      label: texts.fields.potassiumEfficiencyPercent,
      unit: percent,
      required: true,
      fromCatalog: true,
    },
    {
      name: "targetCmolcDm3",
      label: texts.fields.targetCmolcDm3,
      unit: units["cmolc/dm3"],
      hint: texts.fields.targetHint,
      required: false,
      fromCatalog: false,
    },
  ],
};

export function configParamSpecs(section: ConfigSection): readonly ConfigParamSpec[] {
  return PARAM_SPECS[section];
}

export function productOptions(section: ConfigSection): SelectOption[] {
  const labels: Record<string, string> = common.products;
  return products[section].map((product) => ({ value: product.id, label: labels[product.id] ?? product.id }));
}
