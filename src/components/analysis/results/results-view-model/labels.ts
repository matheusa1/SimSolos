import type { Unit } from "@/agronomy/types";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate, formatNumber } from "@/lib/format";
import type { ComparisonRow } from "@/server/analysis/interpret-analysis";

export const { common } = ptBR;
export const texts = ptBR.analysis.results;

export type LabeledKey = ComparisonRow["attribute"];

export function attributeLabel(attribute: LabeledKey): string {
  return common.attributes[attribute];
}

export function classLabel(classKey: string): string {
  const classes: Record<string, string> = common.classes;
  return classes[classKey] ?? classKey;
}

export function productLabel(productId: string): string {
  const labels: Record<string, string> = common.products;
  return labels[productId] ?? productId;
}

export function unitLabel(unit: Unit): string {
  const label = common.units[unit];
  if (label === "") return texts.emptyValue;
  return label;
}

export const percentText = (value: number): string => fillTemplate(texts.percentValue, { value: formatNumber(value, "none") });

/** Lowercase without diacritics, so "fosforo" matches "Fósforo". */
export function normalizeSearchText(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}
