import type { Unit } from "@/agronomy/types";
import { ptBR } from "@/i18n/pt-BR";
import { formatInterval, formatNumber, formatQuantity } from "@/lib/format";
import {
  calculationRules,
  clayBands,
  interpretationRules,
  parameters,
  products,
  sources,
  type AttributeKey,
  type CalculationRule,
  type ClassStatus,
  type InterpretationRule,
  type Product,
  type ProductKind,
  type SourceId,
} from "@/reference-data";

const { common, references, trace } = ptBR;

export const MAIN_SOURCE_ID: SourceId = "pauletti-motta-2019";

/** Input attributes the app accepts but for which no interpretation rule was adopted. */
const ATTRIBUTES_WITHOUT_RULE: readonly AttributeKey[] = ["sand", "silt"];

export type ReviewState = "pending" | "stoichiometric";

export type CalculationRuleRow = {
  id: string;
  label: string;
  formula: string;
  sources: string;
  review: ReviewState;
  assumption: string | null;
};

export type InterpretationClassRow = {
  classKey: string;
  status: ClassStatus;
  interval: string;
};

export type InterpretationRuleView = {
  id: string;
  attributeLabel: string;
  methodLabel: string;
  clayBandLabel: string | null;
  unitLabel: string;
  sources: string;
  review: ReviewState;
  rows: InterpretationClassRow[];
};

export type LabeledValue = { label: string; value: string };

export type NutrientTargetRow = { clayBand: string; phosphorus: string; potassium: string };

export type ProductTable = {
  kind: ProductKind;
  title: string;
  columns: string[];
  rows: { id: string; label: string; values: string[] }[];
};

export function reviewState(needsReview: boolean): ReviewState {
  if (needsReview) return "pending";
  return "stoichiometric";
}

export function shortCitations(sourceIds: readonly SourceId[]): string {
  return sourceIds.map((id) => sources[id].shortCitation).join("; ");
}

function lookup(map: Record<string, string>, key: string): string {
  return map[key] ?? key;
}

function assumptionText(key: string | undefined): string | null {
  if (key === undefined) return null;
  return lookup(trace.assumptions, key);
}

function unitLabel(unit: Unit): string {
  return lookup(common.units, unit) || common.emptyValue;
}

export function mainSourceCitation(): string {
  return sources[MAIN_SOURCE_ID].citation;
}

export function calculationRuleRows(rules: readonly CalculationRule[] = calculationRules): CalculationRuleRow[] {
  return rules.map((rule) => ({
    id: rule.id,
    label: references.calculationRules[rule.id],
    formula: rule.formula,
    sources: shortCitations(rule.sourceIds),
    review: reviewState(rule.needsReview),
    assumption: assumptionText(rule.assumptionKey),
  }));
}

function clayBandLabel(rule: InterpretationRule): string | null {
  const band = rule.conditions.clayBand;
  if (band === undefined) return null;
  return common.clayBands[band];
}

export function interpretationRuleViews(
  rules: readonly InterpretationRule[] = interpretationRules,
): InterpretationRuleView[] {
  return rules.map((rule) => ({
    id: rule.id,
    attributeLabel: common.attributes[rule.attribute],
    methodLabel: lookup(common.methods, rule.method),
    clayBandLabel: clayBandLabel(rule),
    unitLabel: unitLabel(rule.unit),
    sources: shortCitations(rule.sourceIds),
    review: reviewState(rule.needsReview),
    rows: rule.classes.map((cls) => ({
      classKey: cls.classKey,
      status: cls.status,
      interval: formatInterval(cls.interval, rule.unit),
    })),
  }));
}

export function attributesWithoutRuleLabels(rules: readonly InterpretationRule[] = interpretationRules): string[] {
  const covered = new Set(rules.map((rule) => rule.attribute));
  return ATTRIBUTES_WITHOUT_RULE.filter((key) => !covered.has(key)).map((key) => common.attributes[key]);
}

export function limingItems(): LabeledValue[] {
  const labels = references.parameters.liming;
  return [
    { label: labels.referenceDepth, value: formatQuantity(parameters.liming.referenceDepthCm, "cm") },
    { label: labels.defaultTarget, value: formatQuantity(parameters.liming.defaultTargetBaseSaturation, "percent") },
    {
      label: labels.tolerance,
      value: formatQuantity(parameters.calciumMagnesiumTolerance.cmolcDm3, "cmolc/dm3"),
    },
  ];
}

export function nutrientTargetRows(): NutrientTargetRow[] {
  return clayBands.map((band) => {
    const target = parameters.nutrientTargets.byClayBand[band.key];
    return {
      clayBand: common.clayBands[band.key],
      phosphorus: formatQuantity(target.phosphorusMgDm3, "mg/dm3"),
      potassium: formatQuantity(target.potassiumCmolcDm3, "cmolc/dm3"),
    };
  });
}

export function gypsumItems(): LabeledValue[] {
  const labels = references.parameters.gypsum;
  return [
    {
      label: labels.clayFactor,
      value: `${formatNumber(parameters.gypsum.clayFactorKgHaPerPercent, "none")} ${labels.clayFactorUnit}`,
    },
    { label: labels.referenceCalcium, value: formatQuantity(parameters.gypsum.referenceCalciumPercent, "percent") },
  ];
}

export function gypsumCriteriaItems(): LabeledValue[] {
  const labels = references.parameters.gypsum;
  const criteria = parameters.gypsum.subsoilCriteria;
  return [
    { label: labels.calciumBelow, value: formatQuantity(criteria.calciumBelowCmolcDm3, "cmolc/dm3") },
    { label: labels.aluminumAbove, value: formatQuantity(criteria.aluminumAboveCmolcDm3, "cmolc/dm3") },
    {
      label: labels.aluminumSaturationAbove,
      value: formatQuantity(criteria.aluminumSaturationAbovePercent, "percent"),
    },
  ];
}

const fieldLabels = references.parameters.products.fields;

const productColumnsByKind: Record<ProductKind, string[]> = {
  lime: [fieldLabels.prnt, fieldLabels.cao, fieldLabels.mgo],
  gypsum: [fieldLabels.calcium, fieldLabels.sulfur],
  phosphorus: [fieldLabels.p2o5, fieldLabels.efficiency],
  potassium: [fieldLabels.k2o, fieldLabels.efficiency],
};

function productNumbers(product: Product): number[] {
  switch (product.kind) {
    case "lime":
      return [product.prnt, product.caoPercent, product.mgoPercent];
    case "gypsum":
      return [product.calciumPercent, product.sulfurPercent];
    case "phosphorus":
      return [product.p2o5Percent, product.efficiencyPercent];
    case "potassium":
      return [product.k2oPercent, product.efficiencyPercent];
  }
}

const PRODUCT_KINDS: readonly ProductKind[] = ["lime", "gypsum", "phosphorus", "potassium"];

export function productTables(): ProductTable[] {
  return PRODUCT_KINDS.map((kind) => {
    const list: readonly Product[] = products[kind];
    return {
      kind,
      title: references.parameters.products.kinds[kind],
      columns: productColumnsByKind[kind],
      rows: list.map((product) => ({
        id: product.id,
        label: lookup(common.products, product.id),
        values: productNumbers(product).map((value) => formatNumber(value, "none")),
      })),
    };
  });
}

export function bibliography(): { id: SourceId; citation: string }[] {
  return Object.values(sources)
    .map((source) => ({ id: source.id, citation: source.citation }))
    .sort((a, b) => a.citation.localeCompare(b.citation, "pt-BR"));
}
