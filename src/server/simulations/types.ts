import type { CalculationStep } from "@/agronomy/types";
import type { FieldErrors } from "@/server/schemas/parse";

/** One compared product: its id, the validated (possibly edited) parameters, optional price (R$/t) and its own result. */
export type ProductSimulation<P, R> = {
  productId: string;
  params: P;
  pricePerTon: number | null;
  result: R;
  steps: CalculationStep[];
};

/** Same scenario computed for each product side by side; products keep the input order. */
export type SimulationResult<P, R> = { sharedSteps: CalculationStep[]; products: ProductSimulation<P, R>[] };

export type SimulationResponse<P, R> =
  | { ok: true; result: SimulationResult<P, R> }
  | { ok: false; fieldErrors: FieldErrors };
