import type { ProductKind } from "@/reference-data";
import type { FieldErrors } from "@/server/schemas/parse";
import {
  simulateGypsumAction,
  simulateLimingAction,
  simulatePhosphorusAction,
  simulatePotassiumAction,
} from "@/server/simulations/actions";
import type { SimulationResponse, SimulationResult } from "@/server/simulations/types";
import {
  gypsumResultModel,
  limingResultModel,
  phosphorusResultModel,
  potassiumResultModel,
  type SimulationResultModel,
} from "./simulation-results-model";

export type SimulationRunResponse =
  | { ok: true; model: SimulationResultModel }
  | { ok: false; fieldErrors: FieldErrors };

export type SimulationRunner = (raw: unknown) => Promise<SimulationRunResponse>;

function runner<P, R>(
  action: (raw: unknown) => Promise<SimulationResponse<P, R>>,
  toModel: (result: SimulationResult<P, R>) => SimulationResultModel,
): SimulationRunner {
  return async (raw) => {
    const response = await action(raw);
    if (!response.ok) return response;
    return { ok: true, model: toModel(response.result) };
  };
}

/** Server action of each simulation, with its result already shaped for the screen. */
export const simulationRunners: Record<ProductKind, SimulationRunner> = {
  phosphorus: runner(simulatePhosphorusAction, phosphorusResultModel),
  potassium: runner(simulatePotassiumAction, potassiumResultModel),
  lime: runner(simulateLimingAction, limingResultModel),
  gypsum: runner(simulateGypsumAction, gypsumResultModel),
};
