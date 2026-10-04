import { computePhosphorusRaise, type NutrientRaiseResult } from "@/agronomy/nutrient-raise";
import { phosphorusSimulationSchema } from "@/server/schemas/simulations";
import { runSimulation } from "./run-simulation";
import type { SimulationResponse } from "./types";

export type PhosphorusSourceSimulationParams = { p2o5Percent: number; efficiencyPercent: number };

export function simulatePhosphorus(
  raw: unknown,
): SimulationResponse<PhosphorusSourceSimulationParams, NutrientRaiseResult> {
  return runSimulation(phosphorusSimulationSchema, raw, (input) => ({
    sharedSteps: [],
    computeProduct: (source: PhosphorusSourceSimulationParams) =>
      computePhosphorusRaise({
        current: input.current,
        target: input.target,
        depthCm: input.depthCm,
        source: { concentrationPercent: source.p2o5Percent, efficiencyPercent: source.efficiencyPercent },
      }),
  }));
}
