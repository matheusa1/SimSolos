import { describe, expect, it } from "vitest";
import { convertPotassiumToCmolc } from "@/agronomy/conversions";
import { computePotassiumRaise } from "@/agronomy/nutrient-raise";
import { simulatePotassium } from "./potassium";

const catalogProducts = [
  { productId: "potassiumSulfate", k2oPercent: 50, efficiencyPercent: 70 },
  { productId: "potassiumChloride", k2oPercent: 60, efficiencyPercent: 70 },
];

const baseInput = {
  current: 0.12,
  potassiumUnit: "cmolc/dm3",
  target: 0.3,
  depthCm: 20,
  products: catalogProducts,
};

function expected(current: number, params: { k2oPercent: number; efficiencyPercent: number }) {
  return computePotassiumRaise({
    current,
    target: 0.3,
    depthCm: 20,
    source: { concentrationPercent: params.k2oPercent, efficiencyPercent: params.efficiencyPercent },
  });
}

describe("simulatePotassium", () => {
  it("should return every product in input order with results from computePotassiumRaise", () => {
    const response = simulatePotassium(baseInput);
    if (!response.ok) throw new Error("expected ok");

    expect(response.result.sharedSteps).toEqual([]);
    expect(response.result.products).toHaveLength(2);
    response.result.products.forEach((simulation, index) => {
      const { productId, ...params } = catalogProducts[index]!;
      const direct = expected(0.12, params);
      expect(simulation).toEqual({ productId, params, pricePerTon: null, result: direct.value, steps: direct.steps });
    });
  });

  it("should convert a mg/dm³ level once and expose the conversion as a shared step", () => {
    const response = simulatePotassium({ ...baseInput, current: "46,9", potassiumUnit: "mg/dm3" });
    if (!response.ok) throw new Error("expected ok");

    const conversion = convertPotassiumToCmolc(46.9, "mg/dm3");
    expect(response.result.sharedSteps).toEqual(conversion.steps);
    expect(response.result.sharedSteps).toHaveLength(1);
    expect(response.result.products[0]!.result).toEqual(expected(conversion.value, catalogProducts[0]!).value);
  });

  it("should use the edited K₂O concentration", () => {
    const response = simulatePotassium({
      ...baseInput,
      products: [{ productId: "potassiumChloride", k2oPercent: "58,5", efficiencyPercent: 70 }],
    });
    if (!response.ok) throw new Error("expected ok");

    const [simulation] = response.result.products;
    expect(simulation!.params).toEqual({ k2oPercent: 58.5, efficiencyPercent: 70 });
    expect(simulation!.result.doseKgHa).toBe(expected(0.12, { k2oPercent: 58.5, efficiencyPercent: 70 }).value.doseKgHa);
  });

  it("should return field errors for an invalid unit and product", () => {
    const response = simulatePotassium({
      ...baseInput,
      potassiumUnit: "ppm",
      products: [catalogProducts[0], { ...catalogProducts[1], efficiencyPercent: 0 }],
    });

    expect(response.ok).toBe(false);
    if (response.ok) return;
    expect(Object.keys(response.fieldErrors).sort()).toEqual(["potassiumUnit", "products.1.efficiencyPercent"]);
  });

  it("should return a field error when no product is given", () => {
    const response = simulatePotassium({ ...baseInput, products: [] });

    expect(response.ok).toBe(false);
    if (response.ok) return;
    expect(response.fieldErrors.products).toHaveLength(1);
  });

  it("should return a JSON-serializable result", () => {
    const response = simulatePotassium({ ...baseInput, potassiumUnit: "mg/dm3", current: 40 });

    expect(JSON.parse(JSON.stringify(response))).toEqual(response);
  });
});
