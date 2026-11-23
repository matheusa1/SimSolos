import type { LimeParameters, LimingResult } from "@/agronomy/liming";
import { fillTemplate, formatNumber } from "@/lib/format";
import type { SimulationResult } from "@/server/simulations/types";
import { buildModel, simulations, texts, unitLabel } from "./build-model";
import type { SimulationResultModel } from "./types";

function supplyText(result: LimingResult): string {
  if (!result.needed) return texts.emptyValue;
  return fillTemplate(texts.supplyValue, {
    calcium: formatNumber(result.calciumSupply, "cmolc/dm3"),
    magnesium: formatNumber(result.magnesiumSupply, "cmolc/dm3"),
    unit: unitLabel("cmolc/dm3"),
  });
}

export function limingResultModel(result: SimulationResult<LimeParameters, LimingResult>): SimulationResultModel {
  return buildModel("lime", result, {
    doseUnit: "t/ha",
    dose: (limingResult) => (limingResult.needed ? limingResult.doseTHa : null),
    benefit: {
      label: simulations.costBenefit.benefitLabels.lime,
      unit: "cmolc/dm3",
      value: (limingResult) => (limingResult.needed ? limingResult.calciumSupply + limingResult.magnesiumSupply : 0),
    },
    extraColumns: [texts.supply],
    extraCells: ({ result: limingResult }) => [supplyText(limingResult)],
  });
}
