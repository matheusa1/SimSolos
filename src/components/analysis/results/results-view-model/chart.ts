import type { Unit } from "@/agronomy/types";
import { fillTemplate, formatNumber, formatQuantity } from "@/lib/format";
import type { ComparisonRow } from "@/server/analysis/interpret-analysis";
import { attributeLabel, common, texts, type LabeledKey } from "./labels";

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
