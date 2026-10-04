import { ptBR } from "@/i18n/pt-BR";
import { findProduct, products } from "@/reference-data";
import type { DefaultCorrectionConfig } from "@/server/analysis/defaults";
import { stringifyNumber, type AnalysisFormValues, type SelectOption } from "./analysis-form-model";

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

const PARAM_SPECS: Record<ConfigSection, readonly ConfigParamSpec[]> = {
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

function stringifyOptional(value: number | undefined): string {
  if (value === undefined) return "";
  return stringifyNumber(value);
}

function sectionValues(section: ConfigSection, source: Record<string, unknown>): SectionValues {
  const params = PARAM_SPECS[section].map(({ name }) => {
    const value = source[name];
    return [name, stringifyOptional(typeof value === "number" ? value : undefined)];
  });
  return { [PRODUCT_ID_FIELD]: String(source[PRODUCT_ID_FIELD] ?? ""), ...Object.fromEntries(params) };
}

/** Server defaults as pt-BR strings; absent P/K targets stay empty (clay band reference applies). */
export function initialConfigValues(defaults: DefaultCorrectionConfig): CorrectionConfigValues {
  return {
    lime: sectionValues("lime", defaults.lime),
    phosphorus: sectionValues("phosphorus", defaults.phosphorus),
    potassium: sectionValues("potassium", defaults.potassium),
  };
}

export function updateConfigField(
  values: CorrectionConfigValues,
  section: ConfigSection,
  name: string,
  value: string,
): CorrectionConfigValues {
  return { ...values, [section]: { ...values[section], [name]: value } };
}

/** Choosing a product refills its catalog parameters; the target typed by the user is kept. */
export function selectConfigProduct(
  values: CorrectionConfigValues,
  section: ConfigSection,
  productId: string,
): CorrectionConfigValues {
  const product: Record<string, unknown> | undefined = findProduct(section, productId);
  const current = { ...values[section], [PRODUCT_ID_FIELD]: productId };
  if (!product) return { ...values, [section]: current };
  const refilled = PARAM_SPECS[section]
    .filter((spec) => spec.fromCatalog)
    .map(({ name }) => [name, stringifyOptional(numberOrUndefined(product[name]))]);
  return { ...values, [section]: { ...current, ...Object.fromEntries(refilled) } };
}

function numberOrUndefined(value: unknown): number | undefined {
  return typeof value === "number" ? value : undefined;
}

/** Payload of the server action: every section as typed, numbers still as strings. */
export function toRawConfig(values: CorrectionConfigValues): CorrectionConfigValues {
  return {
    lime: { ...values.lime },
    phosphorus: { ...values.phosphorus },
    potassium: { ...values.potassium },
  };
}

/** Server error key of a settings field ("lime.prnt"). */
export function configErrorPath(section: ConfigSection, name: string): string {
  return `${section}.${name}`;
}

/** Modal edits: the V% target and the correction settings, discarded on cancel. */
export type ConfigDraft = { targetBaseSaturation: string; config: CorrectionConfigValues };

export function createDraft(values: AnalysisFormValues, config: CorrectionConfigValues): ConfigDraft {
  return { targetBaseSaturation: values.targetBaseSaturation, config };
}

export function applyDraft(
  values: AnalysisFormValues,
  draft: ConfigDraft,
): { values: AnalysisFormValues; config: CorrectionConfigValues } {
  return { values: { ...values, targetBaseSaturation: draft.targetBaseSaturation }, config: draft.config };
}
