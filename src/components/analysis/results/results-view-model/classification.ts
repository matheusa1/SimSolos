import type { Classification } from "@/agronomy/classification";
import type { Unit } from "@/agronomy/types";
import { fillTemplate, formatNumber } from "@/lib/format";
import { interpretationRules, type AttributeKey, type ClassStatus, type ClayBandKey } from "@/reference-data";
import { attributeLabel, common, normalizeSearchText, texts, unitLabel } from "./labels";

export type ClassificationRowView = {
  attribute: AttributeKey;
  label: string;
  value: string;
  unit: string;
  classKey: string | null;
  status: ClassStatus | null;
};

/** Texture fractions without an adopted rule are still reported in percent. */
const FALLBACK_UNITS: Partial<Record<AttributeKey, Unit>> = { clay: "percent", sand: "percent", silt: "percent" };

function attributeUnit(classification: Classification): Unit {
  if (classification.unit !== null) return classification.unit;
  const rule = interpretationRules.find((item) => item.attribute === classification.attribute);
  return rule?.unit ?? FALLBACK_UNITS[classification.attribute] ?? "none";
}

function classificationRow(classification: Classification): ClassificationRowView {
  const unit = attributeUnit(classification);
  return {
    attribute: classification.attribute,
    label: attributeLabel(classification.attribute),
    value: formatNumber(classification.value, unit),
    unit: unitLabel(unit),
    classKey: classification.classKey,
    status: classification.status,
  };
}

export function classificationRows(classifications: readonly Classification[]): ClassificationRowView[] {
  return classifications.map(classificationRow);
}

export function filterClassificationRows(
  rows: readonly ClassificationRowView[],
  query: string,
): ClassificationRowView[] {
  const needle = normalizeSearchText(query);
  if (needle === "") return [...rows];
  return rows.filter((row) => normalizeSearchText(row.label).includes(needle));
}

export function hasNonClassifiable(classifications: readonly Classification[]): boolean {
  return classifications.some((item) => !item.classifiable);
}

export function clayBandText(clayBand: ClayBandKey): string {
  return fillTemplate(texts.classification.clayBand, { band: common.clayBands[clayBand] });
}

/** Notice listing the attributes classified with the browser's customized bounds; null with the defaults. */
export function customizedRulesText(attributes: readonly AttributeKey[]): string | null {
  if (attributes.length === 0) return null;
  return fillTemplate(texts.classification.customized, { attributes: attributes.map(attributeLabel).join(", ") });
}
