import { findProduct } from "@/reference-data";
import type { DefaultCorrectionConfig } from "@/server/analysis/defaults";
import { stringifyNumber } from "../analysis-form-model";
import {
  PARAM_SPECS,
  PRODUCT_ID_FIELD,
  type ConfigSection,
  type CorrectionConfigValues,
  type SectionValues,
} from "./param-specs";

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
