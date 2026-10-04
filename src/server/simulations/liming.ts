import { computeLiming, type LimeParameters, type LimingResult } from "@/agronomy/liming";
import { limingSimulationSchema } from "@/server/schemas/simulations";
import { runSimulation } from "./run-simulation";
import type { SimulationResponse } from "./types";

export function simulateLiming(raw: unknown): SimulationResponse<LimeParameters, LimingResult> {
  return runSimulation(limingSimulationSchema, raw, (input) => ({
    sharedSteps: [],
    computeProduct: (product: LimeParameters) =>
      computeLiming({
        baseSaturation: input.baseSaturation,
        targetBaseSaturation: input.targetBaseSaturation,
        potentialCec: input.potentialCec,
        depthCm: input.depthCm,
        product,
      }),
  }));
}
