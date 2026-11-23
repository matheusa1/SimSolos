import { describe, expect, it } from "vitest";
import { computePhosphorusRaise } from "@/agronomy/nutrient-raise";
import { simulatePhosphorus } from "./phosphorus";

const catalogProducts = [
  { productId: "tripleSuperphosphate", p2o5Percent: 46, efficiencyPercent: 30 },
  { productId: "singleSuperphosphate", p2o5Percent: 18, efficiencyPercent: 30 },
  { productId: "reactiveRockPhosphate", p2o5Percent: 29, efficiencyPercent: 20 },
];

const baseInput = { current: 6.2, target: 18, depthCm: 20, products: catalogProducts };

function expected(params: { p2o5Percent: number; efficiencyPercent: number }) {
  return computePhosphorusRaise({
    current: 6.2,
    target: 18,
    depthCm: 20,
    source: { concentrationPercent: params.p2o5Percent, efficiencyPercent: params.efficiencyPercent },
  });
}

describe("simulatePhosphorus", () => {
  it("should return every product in input order with results from computePhosphorusRaise", () => {
    const response = simulatePhosphorus(baseInput);
    if (!response.ok) throw new Error("expected ok");

    expect(response.result.sharedSteps).toEqual([]);
    expect(response.result.products).toHaveLength(3);
    response.result.products.forEach((simulation, index) => {
      const { productId, ...params } = catalogProducts[index]!;
      const direct = expected(params);
      expect(simulation).toEqual({ productId, params, pricePerTon: null, result: direct.value, steps: direct.steps });
    });
  });

  it("should accept comma-decimal strings", () => {
    const response = simulatePhosphorus({
      ...baseInput,
      current: "6,2",
      products: [{ productId: "tripleSuperphosphate", p2o5Percent: "46", efficiencyPercent: "30,0" }],
    });
    if (!response.ok) throw new Error("expected ok");

    expect(response.result.products[0]!.result).toEqual(expected({ p2o5Percent: 46, efficiencyPercent: 30 }).value);
  });

  it("should use the edited source efficiency", () => {
    const response = simulatePhosphorus({
      ...baseInput,
      products: [{ productId: "tripleSuperphosphate", p2o5Percent: 46, efficiencyPercent: 40 }],
    });
    if (!response.ok) throw new Error("expected ok");

    const dose = response.result.products[0]!.result.doseKgHa;
    expect(dose).toBe(expected({ p2o5Percent: 46, efficiencyPercent: 40 }).value.doseKgHa);
    expect(dose).toBeLessThan(expected({ p2o5Percent: 46, efficiencyPercent: 30 }).value.doseKgHa);
  });

  it("should return field errors for an invalid current level", () => {
    const response = simulatePhosphorus({ ...baseInput, current: "x" });

    expect(response.ok).toBe(false);
    if (response.ok) return;
    expect(Object.keys(response.fieldErrors)).toEqual(["current"]);
  });

  it("should return a field error when no product is given", () => {
    const response = simulatePhosphorus({ ...baseInput, products: undefined });

    expect(response.ok).toBe(false);
    if (response.ok) return;
    expect(response.fieldErrors.products).toHaveLength(1);
  });

  it("should return a JSON-serializable result", () => {
    const response = simulatePhosphorus(baseInput);

    expect(JSON.parse(JSON.stringify(response))).toEqual(response);
  });
});
