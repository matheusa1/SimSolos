import type { NutrientRaiseResult } from "@/agronomy/nutrient-raise";
import type { Unit } from "@/agronomy/types";
import { formatNumber } from "@/lib/format";
import type { PhosphorusSourceSimulationParams } from "@/server/simulations/phosphorus";
import type { PotassiumSourceSimulationParams } from "@/server/simulations/potassium";
import type { SimulationResult } from "@/server/simulations/types";
import { buildModel, columnWithUnit, texts, unitLabel, valueWhenNeeded } from "./build-model";
import type { KindColumns, SimulationResultModel } from "./types";

function nutrientColumns<P>(oxideLabel: string, soilUnit: Unit): KindColumns<P, NutrientRaiseResult> {
  return {
    doseUnit: "kg/ha",
    dose: (result) => (result.needed ? result.doseKgHa : null),
    extraColumns: [
      columnWithUnit(oxideLabel, unitLabel("kg/ha")),
      columnWithUnit(texts.estimatedAfter, unitLabel(soilUnit)),
    ],
    extraCells: ({ result }) => [
      valueWhenNeeded(result.needed, result.oxideKgHa, "kg/ha"),
      formatNumber(result.estimatedAfter, soilUnit),
    ],
  };
}

export function phosphorusResultModel(
  result: SimulationResult<PhosphorusSourceSimulationParams, NutrientRaiseResult>,
): SimulationResultModel {
  return buildModel("phosphorus", result, nutrientColumns(texts.p2o5, "mg/dm3"));
}

export function potassiumResultModel(
  result: SimulationResult<PotassiumSourceSimulationParams, NutrientRaiseResult>,
): SimulationResultModel {
  return buildModel("potassium", result, nutrientColumns(texts.k2o, "cmolc/dm3"));
}
