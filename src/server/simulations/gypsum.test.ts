import { describe, expect, it } from "vitest";
import { computeGypsum } from "@/agronomy/gypsum";
import { parameters } from "@/reference-data";
import { simulateGypsum } from "./gypsum";

const catalogProducts = [
  { productId: "highPurityGypsum", calciumPercent: 20, sulfurPercent: 16 },
  { productId: "agriculturalGypsum", calciumPercent: 17, sulfurPercent: 14 },
];

const subsoil = { calcium: 0.3, aluminum: 0.6, aluminumSaturation: 25 };

const baseInput = {
  method: "clay50",
  clayPercent: 42,
  subsoilCalcium: 0.3,
  subsoilAluminum: 0.6,
  subsoilAluminumSaturation: 25,
  products: catalogProducts,
};

describe("simulateGypsum", () => {
  it("should return every product in input order with results from computeGypsum", () => {
    const response = simulateGypsum(baseInput);
    if (!response.ok) throw new Error("expected ok");

    expect(response.result.sharedSteps).toEqual([]);
    expect(response.result.products).toHaveLength(2);
    response.result.products.forEach((simulation, index) => {
      const { productId, ...product } = catalogProducts[index]!;
      const direct = computeGypsum({ method: "clay50", clayPercent: 42, product, subsoil }, parameters.gypsum);
      expect(simulation).toEqual({
        productId,
        params: product,
        pricePerTon: null,
        result: direct.value,
        steps: direct.steps,
      });
    });
  });

  it("should not evaluate the criteria when no subsoil data is given", () => {
    const response = simulateGypsum({ method: "clay50", clayPercent: "42", products: catalogProducts, subsoilCalcium: "" });
    if (!response.ok) throw new Error("expected ok");

    const [simulation] = response.result.products;
    expect(simulation!.result.criteria).toEqual({ evaluated: false, indicated: null, triggers: [] });
    expect(simulation!.result).toEqual(
      computeGypsum({ method: "clay50", clayPercent: 42, product: { calciumPercent: 20, sulfurPercent: 16 } }, parameters.gypsum).value,
    );
  });

  it("should evaluate only the subsoil values that were informed", () => {
    const response = simulateGypsum({ method: "clay50", clayPercent: 42, subsoilAluminum: "0,6", products: [catalogProducts[0]] });
    if (!response.ok) throw new Error("expected ok");

    const direct = computeGypsum(
      { method: "clay50", clayPercent: 42, product: { calciumPercent: 20, sulfurPercent: 16 }, subsoil: { aluminum: 0.6 } },
      parameters.gypsum,
    );
    expect(response.result.products[0]!.steps).toEqual(direct.steps);
    expect(response.result.products[0]!.result.criteria.triggers).toEqual(["highAluminum"]);
  });

  it("should use the edited calcium content", () => {
    const response = simulateGypsum({
      ...baseInput,
      products: [{ productId: "agriculturalGypsum", calciumPercent: "18,5", sulfurPercent: 14 }],
    });
    if (!response.ok) throw new Error("expected ok");

    const product = { calciumPercent: 18.5, sulfurPercent: 14 };
    expect(response.result.products[0]!.params).toEqual(product);
    expect(response.result.products[0]!.result).toEqual(
      computeGypsum({ method: "clay50", clayPercent: 42, product, subsoil }, parameters.gypsum).value,
    );
  });

  it("should carry the price apart from params and the computation", () => {
    const response = simulateGypsum({
      ...baseInput,
      products: [{ ...catalogProducts[1], pricePerTon: "350,5" }, catalogProducts[0]],
    });
    if (!response.ok) throw new Error("expected ok");

    const [priced, unpriced] = response.result.products;
    const { productId, ...product } = catalogProducts[1]!;
    const direct = computeGypsum({ method: "clay50", clayPercent: 42, product, subsoil }, parameters.gypsum);
    expect(priced).toEqual({ productId, params: product, pricePerTon: 350.5, result: direct.value, steps: direct.steps });
    expect(priced!.params).not.toHaveProperty("pricePerTon");
    expect(unpriced!.pricePerTon).toBeNull();
  });

  it("CA02: should report an invalid price at products.<i>.pricePerTon", () => {
    const response = simulateGypsum({
      ...baseInput,
      products: [catalogProducts[0], { ...catalogProducts[1], pricePerTon: "-1" }],
    });

    expect(response.ok).toBe(false);
    if (response.ok) return;
    expect(Object.keys(response.fieldErrors)).toEqual(["products.1.pricePerTon"]);
  });

  it("should return field errors for invalid inputs", () => {
    const response = simulateGypsum({
      ...baseInput,
      clayPercent: "",
      products: [catalogProducts[0], { productId: "unknownGypsum", calciumPercent: 17, sulfurPercent: 14 }],
    });

    expect(response.ok).toBe(false);
    if (response.ok) return;
    expect(Object.keys(response.fieldErrors).sort()).toEqual(["clayPercent", "products.1.productId"]);
  });

  it("should return a field error when no product is given", () => {
    const response = simulateGypsum({ ...baseInput, products: [] });

    expect(response.ok).toBe(false);
    if (response.ok) return;
    expect(response.fieldErrors.products).toHaveLength(1);
  });

  it("should return a JSON-serializable result", () => {
    const response = simulateGypsum(baseInput);

    expect(JSON.parse(JSON.stringify(response))).toEqual(response);
  });

  describe("method selection", () => {
    const cecInput = {
      subsoilCalcium: "0,2",
      subsoilMagnesium: "0,2",
      subsoilPotassium: "0,09",
      subsoilAluminum: "1,4",
      products: [catalogProducts[1]],
    };

    it("should use the calcium saturation on CTCe method when none is chosen", () => {
      const response = simulateGypsum(cecInput);
      if (!response.ok) throw new Error("expected ok");
      expect(response.result.products[0]!.result.requirementKgHa).toBeCloseTo(5977.6, 6);
    });

    it("should require the four CEC cations and not the clay for calciumCec", () => {
      const response = simulateGypsum({ method: "calciumCec", products: [catalogProducts[1]], subsoilCalcium: "0,2" });
      if (response.ok) throw new Error("expected errors");
      expect(Object.keys(response.fieldErrors).sort()).toEqual(["subsoilAluminum", "subsoilMagnesium", "subsoilPotassium"]);
    });

    it.each(["clay50", "clay60"])("should require the clay content for %s", (method) => {
      const response = simulateGypsum({ method, products: [catalogProducts[1]] });
      if (response.ok) throw new Error("expected errors");
      expect(Object.keys(response.fieldErrors)).toEqual(["clayPercent"]);
    });

    it("should use factor 60 for clay60", () => {
      const response = simulateGypsum({ method: "clay60", clayPercent: 17, products: [catalogProducts[1]] });
      if (!response.ok) throw new Error("expected ok");
      expect(response.result.products[0]!.result.requirementKgHa).toBe(1020);
    });

    it("should reject an unknown method", () => {
      const response = simulateGypsum({ ...cecInput, method: "other" });
      if (response.ok) throw new Error("expected errors");
      expect(Object.keys(response.fieldErrors)).toEqual(["method"]);
    });
  });
});
