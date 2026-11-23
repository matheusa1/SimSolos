import { describe, expect, it } from "vitest";
import { simulateGypsum } from "./simulations/gypsum";
import { simulateLiming } from "./simulations/liming";
import { simulatePhosphorus } from "./simulations/phosphorus";
import { simulatePotassium } from "./simulations/potassium";

/**
 * Evaluation scenarios from docs/cenarios-teste/cenarios-avaliacao.md.
 * Expected values come from docs/cenarios-teste/expected_values.py, computed outside the application.
 */

function simulationProducts<R>(response: { ok: true; result: { products: { result: R }[] } } | { ok: false }) {
  if (!response.ok) throw new Error("Expected ok simulation");
  return response.result.products.map((product) => product.result);
}

describe("CEN-07 — liming with products of different PRNT", () => {
  it("should compute the dose and the Ca/Mg supply of each lime", () => {
    const [dolomitic, calcitic, magnesian] = simulationProducts(
      simulateLiming({
        baseSaturation: 34.599156118143455,
        targetBaseSaturation: 70,
        potentialCec: 9.48,
        depthCm: 20,
        products: [
          { productId: "dolomiticLime", prnt: 85, caoPercent: 30, mgoPercent: 18 },
          { productId: "calciticLime", prnt: 90, caoPercent: 42, mgoPercent: 4 },
          { productId: "magnesianLime", prnt: 78, caoPercent: 32, mgoPercent: 12 },
        ],
      }),
    );
    expect(dolomitic!.doseTHa).toBeCloseTo(3.948235, 6);
    expect(dolomitic!.calciumSupply).toBeCloseTo(1.795292, 6);
    expect(dolomitic!.magnesiumSupply).toBeCloseTo(1.498958, 6);
    expect(calcitic!.doseTHa).toBeCloseTo(3.728889, 6);
    expect(magnesian!.doseTHa).toBeCloseTo(4.302564, 6);
  });
});

describe("CEN-09 — liming not needed", () => {
  it("should return dose zero when V₁ ≥ V₂", () => {
    const [result] = simulationProducts(
      simulateLiming({
        baseSaturation: 72,
        targetBaseSaturation: 70,
        potentialCec: 9.48,
        depthCm: 20,
        products: [{ productId: "dolomiticLime", prnt: 85, caoPercent: 30, mgoPercent: 18 }],
      }),
    );
    expect(result!.needed).toBe(false);
    expect(result!.doseTHa).toBe(0);
  });
});

describe("CEN-10 — phosphorus raise with sources of different concentration", () => {
  it("should compute P, P₂O₅ and the dose of each source", () => {
    const [triple, single] = simulationProducts(
      simulatePhosphorus({
        current: 6.4,
        target: 10,
        depthCm: 20,
        products: [
          { productId: "tripleSuperphosphate", p2o5Percent: 46, efficiencyPercent: 30 },
          { productId: "singleSuperphosphate", p2o5Percent: 18, efficiencyPercent: 30 },
        ],
      }),
    );
    expect(triple!.elementKgHa).toBeCloseTo(7.2, 6);
    expect(triple!.oxideKgHa).toBeCloseTo(16.49808, 6);
    expect(triple!.doseKgHa).toBeCloseTo(119.551304, 5);
    expect(single!.doseKgHa).toBeCloseTo(305.52, 5);
  });
});

describe("CEN-11 — potassium raise with sources of different concentration", () => {
  it("should compute K, K₂O and the dose of each source", () => {
    const [chloride, sulfate] = simulationProducts(
      simulatePotassium({
        current: 0.18,
        potassiumUnit: "cmolc/dm3",
        target: 0.3,
        depthCm: 20,
        products: [
          { productId: "potassiumChloride", k2oPercent: 60, efficiencyPercent: 70 },
          { productId: "potassiumSulfate", k2oPercent: 50, efficiencyPercent: 70 },
        ],
      }),
    );
    expect(chloride!.elementKgHa).toBeCloseTo(93.8352, 5);
    expect(chloride!.oxideKgHa).toBeCloseTo(113.033882, 5);
    expect(chloride!.doseKgHa).toBeCloseTo(269.12829, 4);
    expect(sulfate!.doseKgHa).toBeCloseTo(322.953948, 4);
  });
});

describe("CEN-12 — nutrient already at the target", () => {
  it("should return dose zero for phosphorus above the target", () => {
    const [result] = simulationProducts(
      simulatePhosphorus({
        current: 12,
        target: 10,
        depthCm: 20,
        products: [{ productId: "tripleSuperphosphate", p2o5Percent: 46, efficiencyPercent: 30 }],
      }),
    );
    expect(result!.needed).toBe(false);
    expect(result!.doseKgHa).toBe(0);
  });
});

describe("CEN-13 — gypsum, independent from liming", () => {
  const products = [
    { productId: "agriculturalGypsum", calciumPercent: 17, sulfurPercent: 14 },
    { productId: "highPurityGypsum", calciumPercent: 20, sulfurPercent: 16 },
  ];

  it("should compute the dose, Ca and S of each product and evaluate the subsoil criteria", () => {
    const [agricultural, highPurity] = simulationProducts(
      simulateGypsum({ method: "clay50", clayPercent: 42, subsoilCalcium: 0.3, subsoilAluminum: 0.6, subsoilAluminumSaturation: 25, products }),
    );
    expect(agricultural!.doseKgHa).toBeCloseTo(2100, 6);
    expect(agricultural!.calciumKgHa).toBeCloseTo(357, 6);
    expect(agricultural!.sulfurKgHa).toBeCloseTo(294, 6);
    expect(highPurity!.doseKgHa).toBeCloseTo(1785, 6);
    expect(highPurity!.sulfurKgHa).toBeCloseTo(285.6, 6);
    expect(agricultural!.criteria.indicated).toBe(true);
  });

  it("should leave the criteria not evaluated without subsoil data", () => {
    const [result] = simulationProducts(simulateGypsum({ method: "clay50", clayPercent: 42, products }));
    expect(result!.criteria.evaluated).toBe(false);
    expect(result!.doseKgHa).toBeCloseTo(2100, 6);
  });
});
