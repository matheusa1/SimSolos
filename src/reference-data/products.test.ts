import { describe, expect, expectTypeOf, it } from "vitest";
import { findProduct, products } from "./products";
import type { LimeProduct, PotassiumSource, Product } from "./types";

const allProducts: Product[] = [...products.lime, ...products.gypsum, ...products.phosphorus, ...products.potassium];

const percentagesOf = (product: Product): number[] => {
  switch (product.kind) {
    case "lime":
      return [product.caoPercent, product.mgoPercent];
    case "gypsum":
      return [product.calciumPercent, product.sulfurPercent];
    case "phosphorus":
      return [product.p2o5Percent, product.efficiencyPercent];
    case "potassium":
      return [product.k2oPercent, product.efficiencyPercent];
  }
};

describe("products", () => {
  it("should group each product under its own kind", () => {
    for (const [kind, list] of Object.entries(products)) {
      for (const product of list) expect(product.kind).toBe(kind);
    }
  });

  it("should have unique ids within each kind", () => {
    for (const list of Object.values(products)) {
      const ids = list.map((product) => product.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("should keep every percentage in (0;100]", () => {
    for (const product of allProducts) {
      for (const percent of percentagesOf(product)) {
        expect(percent).toBeGreaterThan(0);
        expect(percent).toBeLessThanOrEqual(100);
      }
    }
  });

  it("should keep every lime PRNT in (0;200]", () => {
    for (const lime of products.lime) {
      expect(lime.prnt).toBeGreaterThan(0);
      expect(lime.prnt).toBeLessThanOrEqual(200);
    }
  });

  it("should flag every product for review", () => {
    expect(allProducts.every((product) => product.needsReview)).toBe(true);
  });

  it("should list the default products", () => {
    expect(products.lime.map((p) => p.id)).toEqual(["dolomiticLime", "calciticLime", "magnesianLime"]);
    expect(products.gypsum.map((p) => p.id)).toEqual(["agriculturalGypsum", "highPurityGypsum"]);
    expect(products.phosphorus.map((p) => p.id)).toEqual([
      "singleSuperphosphate",
      "tripleSuperphosphate",
      "monoammoniumPhosphate",
      "reactiveRockPhosphate",
    ]);
    expect(products.potassium.map((p) => p.id)).toEqual(["potassiumChloride", "potassiumSulfate"]);
  });

  it("should find a product by kind and id with its specific type", () => {
    const lime = findProduct("lime", "dolomiticLime");
    expectTypeOf(lime).toEqualTypeOf<LimeProduct | undefined>();
    expect(lime).toEqual({ id: "dolomiticLime", kind: "lime", prnt: 85, caoPercent: 30, mgoPercent: 18, needsReview: true });

    const potassium = findProduct("potassium", "potassiumChloride");
    expectTypeOf(potassium).toEqualTypeOf<PotassiumSource | undefined>();
    expect(potassium?.k2oPercent).toBe(60);
  });

  it("should return undefined for an unknown id", () => {
    expect(findProduct("gypsum", "unknown")).toBeUndefined();
  });

  it("should not find a product under a different kind", () => {
    expect(findProduct("lime", "agriculturalGypsum")).toBeUndefined();
  });
});
