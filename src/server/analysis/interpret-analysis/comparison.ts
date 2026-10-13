import type { Classification } from "@/agronomy/classification";
import type { Indicators } from "@/agronomy/indicators";
import type { Unit } from "@/agronomy/types";
import type { Scenario } from "./scenario";
import type { ClassRef, ComparisonRow, SoilSummary } from "./types";

type ComparedAttribute = ComparisonRow["attribute"];

type ComparisonEntry = { attribute: ComparedAttribute; unit: Unit; before: number | null; after: number | null };

function classRefOf(classifications: readonly Classification[], attribute: ComparedAttribute): ClassRef | null {
  const found = classifications.find((item) => item.attribute === attribute);
  return found ? { classKey: found.classKey, status: found.status } : null;
}

function comparisonEntries(soil: SoilSummary, indicators: Indicators, scenario: Scenario): ComparisonEntry[] {
  const after = scenario.indicators;
  const cmolc = "cmolc/dm3";
  return [
    { attribute: "baseSaturation", unit: "percent", before: indicators.baseSaturation, after: after.baseSaturation },
    {
      attribute: "aluminumSaturation",
      unit: "percent",
      before: indicators.aluminumSaturation,
      after: after.aluminumSaturation,
    },
    { attribute: "phCaCl2", unit: "pH", before: soil.phCaCl2, after: null },
    { attribute: "calcium", unit: cmolc, before: soil.calcium, after: scenario.soil.calcium },
    { attribute: "magnesium", unit: cmolc, before: soil.magnesium, after: scenario.soil.magnesium },
    { attribute: "potassium", unit: cmolc, before: soil.potassium, after: scenario.soil.potassium },
    { attribute: "phosphorus", unit: "mg/dm3", before: soil.phosphorus, after: scenario.soil.phosphorus },
    { attribute: "aluminum", unit: cmolc, before: soil.aluminum, after: scenario.soil.aluminum },
    { attribute: "potentialAcidity", unit: cmolc, before: soil.potentialAcidity, after: scenario.soil.potentialAcidity },
    { attribute: "baseSum", unit: cmolc, before: indicators.baseSum, after: after.baseSum },
    { attribute: "effectiveCec", unit: cmolc, before: indicators.effectiveCec, after: after.effectiveCec },
    { attribute: "potentialCec", unit: cmolc, before: indicators.potentialCec, after: after.potentialCec },
  ];
}

/** Rows whose "before" value is not computable (V or m with zero CEC) are omitted. */
export function buildComparison(
  soil: SoilSummary,
  indicators: Indicators,
  classifications: readonly Classification[],
  scenario: Scenario,
): ComparisonRow[] {
  return comparisonEntries(soil, indicators, scenario).flatMap(({ attribute, unit, before, after }) => {
    if (before === null) return [];
    const estimated = after !== null;
    return [
      {
        attribute,
        unit,
        before,
        beforeClass: classRefOf(classifications, attribute),
        after,
        afterClass: estimated ? classRefOf(scenario.classifications, attribute) : null,
        estimated,
      },
    ];
  });
}
