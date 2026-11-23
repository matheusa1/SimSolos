import type { GypsumCriteria, GypsumProductParameters, GypsumResult } from "@/agronomy/gypsum";
import { formatNumber } from "@/lib/format";
import type { SimulationResult } from "@/server/simulations/types";
import { buildModel, columnWithUnit, simulations, texts, unitLabel } from "./build-model";
import type { GypsumCriteriaModel, SimulationResultModel } from "./types";

function criteriaStatus(criteria: GypsumCriteria): string {
  const texts = simulations.gypsumCriteria;
  if (!criteria.evaluated) return texts.notEvaluated;
  if (criteria.indicated) return texts.indicated;
  return texts.notIndicated;
}

/** Criteria depend only on the subsoil data, so every product carries the same ones. */
function gypsumCriteriaModel(result: SimulationResult<GypsumProductParameters, GypsumResult>): GypsumCriteriaModel | null {
  const criteria = result.products[0]?.result.criteria;
  if (!criteria) return null;
  const labels = simulations.gypsumCriteria.triggers;
  return { status: criteriaStatus(criteria), triggers: criteria.triggers.map((trigger) => labels[trigger]) };
}

export function gypsumResultModel(
  result: SimulationResult<GypsumProductParameters, GypsumResult>,
): SimulationResultModel {
  const kgHa = unitLabel("kg/ha");
  return buildModel(
    "gypsum",
    result,
    {
      doseUnit: "kg/ha",
      dose: (gypsumResult) => gypsumResult.doseKgHa,
      benefit: {
        label: simulations.costBenefit.benefitLabels.gypsum,
        unit: "kg/ha",
        value: (gypsumResult) => gypsumResult.sulfurKgHa,
      },
      extraColumns: [columnWithUnit(texts.calcium, kgHa), columnWithUnit(texts.sulfur, kgHa)],
      extraCells: ({ result: gypsumResult }) => [
        formatNumber(gypsumResult.calciumKgHa, "kg/ha"),
        formatNumber(gypsumResult.sulfurKgHa, "kg/ha"),
      ],
    },
    gypsumCriteriaModel(result),
  );
}
