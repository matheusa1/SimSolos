import { describe, expect, it } from "vitest";
import { computeLiming } from "@/agronomy/liming";
import { simulateLiming } from "./liming";

const catalogProducts = [
  { productId: "dolomiticLime", prnt: 85, caoPercent: 30, mgoPercent: 18 },
  { productId: "calciticLime", prnt: 90, caoPercent: 42, mgoPercent: 4 },
  { productId: "magnesianLime", prnt: 78, caoPercent: 32, mgoPercent: 12 },
];

const baseInput = {
  baseSaturation: 34.6,
  targetBaseSaturation: 70,
  potentialCec: 9.48,
  depthCm: 20,
  products: catalogProducts,
};

function expected(product: { prnt: number; caoPercent: number; mgoPercent: number }) {
  return computeLiming({ baseSaturation: 34.6, targetBaseSaturation: 70, potentialCec: 9.48, depthCm: 20, product });
}

describe("simulateLiming", () => {
  it("should return every product in input order with results from computeLiming", () => {
    const response = simulateLiming(baseInput);
    if (!response.ok) throw new Error("expected ok");

    expect(response.result.products.map((product) => product.productId)).toEqual([
      "dolomiticLime",
      "calciticLime",
      "magnesianLime",
    ]);
    response.result.products.forEach((simulation, index) => {
      const { productId, ...params } = catalogProducts[index]!;
      const direct = expected(params);
      expect(simulation.productId).toBe(productId);
      expect(simulation.params).toEqual(params);
      expect(simulation.result).toEqual(direct.value);
      expect(simulation.steps).toEqual(direct.steps);
    });
    expect(response.result.sharedSteps).toEqual([]);
  });

  it("should match the acceptance doses for the catalog limes", () => {
    const response = simulateLiming(baseInput);
    if (!response.ok) throw new Error("expected ok");

    const doses = response.result.products.map((product) => product.result.doseTHa);
    expect(doses[0]).toBeCloseTo(3.95, 2);
    expect(doses[1]).toBeCloseTo(3.73, 2);
    expect(doses[2]).toBeCloseTo(4.3, 2);
  });

  it("should accept comma-decimal strings", () => {
    const response = simulateLiming({
      ...baseInput,
      baseSaturation: "34,6",
      potentialCec: "9,48",
      products: [{ productId: "dolomiticLime", prnt: "85", caoPercent: "30", mgoPercent: "18" }],
    });
    if (!response.ok) throw new Error("expected ok");

    expect(response.result.products[0]!.result).toEqual(
      expected({ prnt: 85, caoPercent: 30, mgoPercent: 18 }).value,
    );
  });

  it("should use the edited product parameters", () => {
    const response = simulateLiming({
      ...baseInput,
      products: [{ productId: "dolomiticLime", prnt: 80, caoPercent: 30, mgoPercent: 18 }],
    });
    if (!response.ok) throw new Error("expected ok");

    const [simulation] = response.result.products;
    expect(simulation!.params.prnt).toBe(80);
    expect(simulation!.result.doseTHa).toBeCloseTo(expected({ prnt: 80, caoPercent: 30, mgoPercent: 18 }).value.doseTHa, 10);
    expect(simulation!.result.doseTHa).toBeGreaterThan(expected(catalogProducts[0]!).value.doseTHa);
  });

  it("should return field errors for invalid product params", () => {
    const response = simulateLiming({
      ...baseInput,
      products: [catalogProducts[0], { ...catalogProducts[1], prnt: "abc" }],
    });

    expect(response.ok).toBe(false);
    if (response.ok) return;
    expect(Object.keys(response.fieldErrors)).toEqual(["products.1.prnt"]);
  });

  it("should return a field error when no product is given", () => {
    const response = simulateLiming({ ...baseInput, products: [] });

    expect(response.ok).toBe(false);
    if (response.ok) return;
    expect(response.fieldErrors.products).toHaveLength(1);
  });

  it("should return a JSON-serializable result", () => {
    const response = simulateLiming(baseInput);

    expect(JSON.parse(JSON.stringify(response))).toEqual(response);
  });
});
