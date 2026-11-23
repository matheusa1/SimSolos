import {
  computeGypsum,
  type CecSubsoilData,
  type GypsumInput,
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
    magnesium: input.subsoilMagnesium,
    potassium: input.subsoilPotassium,
    aluminum: input.subsoilAluminum,
    aluminumSaturation: input.subsoilAluminumSaturation,
  }).filter(([, value]) => value !== undefined);
  return informed.length > 0 ? (Object.fromEntries(informed) as SubsoilData) : undefined;
}

/** The schema already guarantees the fields the chosen method needs; this narrows them for the types. */
function methodInputOf(input: GypsumSimulationInput, subsoil: SubsoilData | undefined) {
  if (input.method === "calciumCec") {
    return { method: input.method, subsoil: subsoil as CecSubsoilData };
  }
  return { method: input.method, clayPercent: input.clayPercent as number, ...(subsoil && { subsoil }) };
}

export function simulateGypsum(raw: unknown): SimulationResponse<GypsumProductParameters, GypsumResult> {
  return runSimulation(gypsumSimulationSchema, raw, (input) => {
    const methodInput = methodInputOf(input, subsoilOf(input));
    return {
      sharedSteps: [],
      computeProduct: (product: GypsumProductParameters) =>
        computeGypsum({ ...methodInput, product } as GypsumInput, parameters.gypsum),
    };
  });
}
