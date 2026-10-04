import type { Classification, OutOfTargetItem } from "@/agronomy/classification";
import type { Indicators } from "@/agronomy/indicators";
import type { Unit } from "@/agronomy/types";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate, formatNumber, formatQuantity } from "@/lib/format";
import {
  calculationRules,
  interpretationRules,
  type AttributeKey,
  type CalculationRuleId,
  type ClassStatus,
  type ClayBandKey,
} from "@/reference-data";
import type {
  AnalysisResult,
  AnalysisTargets,
  ClassRef,
  ComparisonRow,
  CorrectionPlan,
} from "@/server/analysis/interpret-analysis";

const { common } = ptBR;
const texts = ptBR.analysis.results;

type LabeledKey = ComparisonRow["attribute"];

export function attributeLabel(attribute: LabeledKey): string {
  return common.attributes[attribute];
}

function classLabel(classKey: string): string {
  const classes: Record<string, string> = common.classes;
  return classes[classKey] ?? classKey;
}

function productLabel(productId: string): string {
  const labels: Record<string, string> = common.products;
  return labels[productId] ?? productId;
}

function unitLabel(unit: Unit): string {
  const label = common.units[unit];
  if (label === "") return texts.emptyValue;
  return label;
}

const percentText = (value: number): string => fillTemplate(texts.percentValue, { value: formatNumber(value, "none") });

/** Lowercase without diacritics, so "fosforo" matches "Fósforo". */
export function normalizeSearchText(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

// Indicators -----------------------------------------------------------------

export type IndicatorCardView = {
  key: string;
  label: string;
  value: string;
  unit?: string;
  formula?: string;
};

type IndicatorKey = keyof Indicators & CalculationRuleId;

const INDICATOR_UNITS: Record<IndicatorKey, Unit> = {
  baseSum: "cmolc/dm3",
  effectiveCec: "cmolc/dm3",
  potentialCec: "cmolc/dm3",
  baseSaturation: "percent",
  aluminumSaturation: "percent",
};

const INDICATOR_ORDER: readonly IndicatorKey[] = [
  "baseSum",
  "effectiveCec",
  "potentialCec",
  "baseSaturation",
  "aluminumSaturation",
];

/** Right-hand side of the catalog formula ("SB = Ca²⁺ + Mg²⁺ + K⁺" → "Ca²⁺ + Mg²⁺ + K⁺"). */
function formulaExpression(id: CalculationRuleId): string | undefined {
  const rule = calculationRules.find((item) => item.id === id);
  if (!rule) return undefined;
  const [, expression] = rule.formula.split(" = ");
  return expression ?? rule.formula;
}

function indicatorCard(key: IndicatorKey, value: number | null): IndicatorCardView {
  const base = { key, label: attributeLabel(key), formula: formulaExpression(key) };
  if (value === null) return { ...base, value: common.notCalculated };
  const unit = INDICATOR_UNITS[key];
  return { ...base, value: formatNumber(value, unit), unit: common.units[unit] };
}

export function indicatorCards(indicators: Indicators): IndicatorCardView[] {
  return INDICATOR_ORDER.map((key) => indicatorCard(key, indicators[key]));
}

// Classification table ---------------------------------------------------------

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

// Out of target ----------------------------------------------------------------

export type OutOfTargetChipView = { key: string; title: string; description: string };

function outOfTargetChip(item: OutOfTargetItem): OutOfTargetChipView {
  if (item.reason === "belowTarget") {
    return {
      key: `${item.attribute}-${item.reason}`,
      title: texts.outOfTarget.belowTargetTitle,
      description: fillTemplate(texts.outOfTarget.belowTargetText, {
        value: formatNumber(item.value, "percent"),
        target: formatNumber(item.target, "none"),
      }),
    };
  }
  return {
    key: `${item.attribute}-${item.reason}`,
    title: attributeLabel(item.attribute),
    description: fillTemplate(texts.outOfTarget.attentionClassText, {
      value: formatQuantity(item.value, item.unit),
      class: classLabel(item.classKey),
    }),
  };
}

export function outOfTargetChips(items: readonly OutOfTargetItem[]): OutOfTargetChipView[] {
  return items.map(outOfTargetChip);
}

// Correction -----------------------------------------------------------------

export type CorrectionDetailView = { label: string; value: string };

export type CorrectionItemView = {
  key: "lime" | "phosphorus" | "potassium";
  title: string;
  product: string;
  details: CorrectionDetailView[];
  dose: string;
};

function doseText(needed: boolean, dose: number, unit: Unit): string {
  if (!needed) return texts.correction.noNeed;
  return formatQuantity(dose, unit);
}

function targetText(value: number, unit: Unit, defaultApplied: boolean): string {
  const quantity = formatQuantity(value, unit);
  if (!defaultApplied) return quantity;
  return `${quantity} ${texts.correction.defaultTargetNote}`;
}

/** Liming is skipped (not "not needed") when V% could not be computed. */
function limeDoseText(plan: CorrectionPlan["liming"], baseSaturation: number | null): string {
  if (baseSaturation === null) return common.notCalculated;
  return doseText(plan.result.needed, plan.result.doseTHa, "t/ha");
}

function limeItem(plan: CorrectionPlan["liming"], baseSaturation: number | null): CorrectionItemView {
  const labels = texts.correction.lime;
  return {
    key: "lime",
    title: labels.title,
    product: productLabel(plan.productId),
    details: [
      { label: labels.prnt, value: percentText(plan.params.prnt) },
      { label: labels.cao, value: percentText(plan.params.caoPercent) },
      { label: labels.mgo, value: percentText(plan.params.mgoPercent) },
    ],
    dose: limeDoseText(plan, baseSaturation),
  };
}

function phosphorusItem(plan: CorrectionPlan["phosphorus"], targets: AnalysisTargets): CorrectionItemView {
  const labels = texts.correction.phosphorus;
  return {
    key: "phosphorus",
    title: labels.title,
    product: productLabel(plan.productId),
    details: [
      { label: labels.oxide, value: percentText(plan.params.p2o5Percent) },
      { label: labels.efficiency, value: percentText(plan.params.efficiencyPercent) },
      {
        label: labels.target,
        value: targetText(targets.phosphorusMgDm3, "mg/dm3", targets.phosphorusDefaultApplied),
      },
    ],
    dose: doseText(plan.result.needed, plan.result.doseKgHa, "kg/ha"),
  };
}

function potassiumItem(plan: CorrectionPlan["potassium"], targets: AnalysisTargets): CorrectionItemView {
  const labels = texts.correction.potassium;
  return {
    key: "potassium",
    title: labels.title,
    product: productLabel(plan.productId),
    details: [
      { label: labels.oxide, value: percentText(plan.params.k2oPercent) },
      { label: labels.efficiency, value: percentText(plan.params.efficiencyPercent) },
      {
        label: labels.target,
        value: targetText(targets.potassiumCmolcDm3, "cmolc/dm3", targets.potassiumDefaultApplied),
      },
    ],
    dose: doseText(plan.result.needed, plan.result.doseKgHa, "kg/ha"),
  };
}

export function correctionItems(result: AnalysisResult): CorrectionItemView[] {
  const { correction, targets, indicators } = result;
  return [
    limeItem(correction.liming, indicators.baseSaturation),
    phosphorusItem(correction.phosphorus, targets),
    potassiumItem(correction.potassium, targets),
  ];
}

// Comparison -----------------------------------------------------------------

export type ComparisonRowView = {
  attribute: LabeledKey;
  label: string;
  before: string;
  beforeClass: ClassRef | null;
  after: string;
  afterClass: ClassRef | null;
};

function afterText(row: ComparisonRow): string {
  if (row.after === null) return common.notEstimated;
  return formatQuantity(row.after, row.unit);
}

function comparisonRow(row: ComparisonRow): ComparisonRowView {
  return {
    attribute: row.attribute,
    label: attributeLabel(row.attribute),
    before: formatQuantity(row.before, row.unit),
    beforeClass: row.beforeClass,
    after: afterText(row),
    afterClass: row.afterClass,
  };
}

export function comparisonRows(rows: readonly ComparisonRow[]): ComparisonRowView[] {
  return rows.map(comparisonRow);
}

// Chart ------------------------------------------------------------------------

export type ChartDatum = { indicator: string; before: number; after: number };

export type ComparisonChartView = {
  key: LabeledKey;
  title: string;
  unit: Unit;
  data: ChartDatum[];
  summary: string;
};

const CHART_ATTRIBUTES: readonly LabeledKey[] = [
  "baseSaturation",
  "aluminumSaturation",
  "calcium",
  "magnesium",
  "potassium",
  "phosphorus",
];

/** Percent indicators already carry "%" in their label (V%, m%); the others get the unit appended. */
function chartTitle(row: ComparisonRow): string {
  const label = attributeLabel(row.attribute);
  if (row.unit === "percent") return label;
  return `${label} (${common.units[row.unit]})`;
}

function comparisonChart(row: ComparisonRow & { after: number }): ComparisonChartView {
  const label = attributeLabel(row.attribute);
  return {
    key: row.attribute,
    title: chartTitle(row),
    unit: row.unit,
    data: [{ indicator: label, before: row.before, after: row.after }],
    summary: fillTemplate(texts.chart.summary, {
      indicator: label,
      before: formatQuantity(row.before, row.unit),
      after: formatQuantity(row.after, row.unit),
    }),
  };
}

const isCharted = (row: ComparisonRow): row is ComparisonRow & { after: number } =>
  row.after !== null && CHART_ATTRIBUTES.includes(row.attribute);

export function comparisonCharts(rows: readonly ComparisonRow[]): ComparisonChartView[] {
  return rows.filter(isCharted).map(comparisonChart);
}

/** Bar value label formatter in pt-BR for the given unit. */
export function chartValueFormatter(unit: Unit): (value: unknown) => string {
  return (value) => formatNumber(Number(value), unit);
}
