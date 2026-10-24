import {
  computeGypsum,
  type GypsumProductParameters,
  type GypsumResult,
  type SubsoilData,
} from "@/agronomy/gypsum";
import { parameters } from "@/reference-data";
import { gypsumSimulationSchema, type GypsumSimulationInput } from "@/server/schemas/simulations";
import { runSimulation } from "./run-simulation";
import type { SimulationResponse } from "./types";

/** Keeps only the subsoil values that were informed; none informed means no subsoil data. */
function subsoilOf(input: GypsumSimulationInput): SubsoilData | undefined {
  const informed = Object.entries({
    calcium: input.subsoilCalcium,
    aluminum: input.subsoilAluminum,
    aluminumSaturation: input.subsoilAluminumSaturation,
  }).filter(([, value]) => value !== undefined);
  return informed.length > 0 ? (Object.fromEntries(informed) as SubsoilData) : undefined;
}

export function simulateGypsum(raw: unknown): SimulationResponse<GypsumProductParameters, GypsumResult> {
  return runSimulation(gypsumSimulationSchema, raw, (input) => {
    const subsoil = subsoilOf(input);
    return {
      sharedSteps: [],
      computeProduct: (product: GypsumProductParameters) =>
        computeGypsum(
          { clayPercent: input.clayPercent, product, ...(subsoil && { subsoil }) },
          parameters.gypsum,
        ),
    };
  });
}
