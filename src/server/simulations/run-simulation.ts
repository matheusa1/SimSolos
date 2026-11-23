import type { z } from "zod";
import type { CalculationStep, Traced } from "@/agronomy/types";
import { parseInput } from "@/server/schemas/parse";
import type { SimulationResponse } from "./types";

type SimulationInput<P> = { products: Array<P & { productId: string; pricePerTon?: number }> };

/** What every product shares (already traced) and how each product is computed. */
export type SimulationPlan<P, R> = {
  sharedSteps: CalculationStep[];
  computeProduct: (params: P) => Traced<R>;
};

/** Validates the input and computes the same scenario for each product, keeping the input order. */
export function runSimulation<P, R, I extends SimulationInput<P>>(
  schema: z.ZodType<I>,
  raw: unknown,
  plan: (input: I) => SimulationPlan<P, R>,
): SimulationResponse<P, R> {
  const parsed = parseInput(schema, raw);
  if (!parsed.ok) return parsed;

  const { sharedSteps, computeProduct } = plan(parsed.data);
  const products = parsed.data.products.map(({ productId, pricePerTon, ...rest }) => {
    // The validated item without its id and price is exactly the product parameters.
    const params = rest as P;
    const { value, steps } = computeProduct(params);
    return { productId, params, pricePerTon: pricePerTon ?? null, result: value, steps };
  });
  return { ok: true, result: { sharedSteps, products } };
}
