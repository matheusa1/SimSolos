import { convertPotassiumToCmolc } from "@/agronomy/conversions";
import { computePotassiumRaise, type NutrientRaiseResult } from "@/agronomy/nutrient-raise";
import { potassiumSimulationSchema } from "@/server/schemas/simulations";
import { runSimulation } from "./run-simulation";
import type { SimulationResponse } from "./types";

export type PotassiumSourceSimulationParams = { k2oPercent: number; efficiencyPercent: number };

/** The current level is converted to cmolc/dm³ once; the target is already in cmolc/dm³. */
export function simulatePotassium(
  raw: unknown,
): SimulationResponse<PotassiumSourceSimulationParams, NutrientRaiseResult> {
  return runSimulation(potassiumSimulationSchema, raw, (input) => {
    const current = convertPotassiumToCmolc(input.current, input.potassiumUnit);
    return {
      sharedSteps: current.steps,
      computeProduct: (source: PotassiumSourceSimulationParams) =>
        computePotassiumRaise({
          current: current.value,
          target: input.target,
          depthCm: input.depthCm,
          source: { concentrationPercent: source.k2oPercent, efficiencyPercent: source.efficiencyPercent },
        }),
    };
  });
}
