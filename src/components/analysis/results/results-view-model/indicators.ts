import type { Indicators } from "@/agronomy/indicators";
import type { Unit } from "@/agronomy/types";
import { formatNumber } from "@/lib/format";
import { calculationRules, type CalculationRuleId } from "@/reference-data";
import { attributeLabel, common } from "./labels";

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
