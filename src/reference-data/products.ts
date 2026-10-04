import type { ProductCatalog, ProductKind, ProductOfKind } from "./types";

/** Fixed default product list; values may only be overridden per calculation. */
export const products: ProductCatalog = {
  lime: [
    { id: "dolomiticLime", kind: "lime", prnt: 85, caoPercent: 30, mgoPercent: 18, needsReview: true },
    { id: "calciticLime", kind: "lime", prnt: 90, caoPercent: 42, mgoPercent: 4, needsReview: true },
    { id: "magnesianLime", kind: "lime", prnt: 78, caoPercent: 32, mgoPercent: 12, needsReview: true },
  ],
  gypsum: [
    { id: "agriculturalGypsum", kind: "gypsum", calciumPercent: 17, sulfurPercent: 14, needsReview: true },
    { id: "highPurityGypsum", kind: "gypsum", calciumPercent: 20, sulfurPercent: 16, needsReview: true },
  ],
  phosphorus: [
    { id: "singleSuperphosphate", kind: "phosphorus", p2o5Percent: 18, efficiencyPercent: 30, needsReview: true },
    { id: "tripleSuperphosphate", kind: "phosphorus", p2o5Percent: 46, efficiencyPercent: 30, needsReview: true },
    { id: "monoammoniumPhosphate", kind: "phosphorus", p2o5Percent: 52, efficiencyPercent: 30, needsReview: true },
    { id: "reactiveRockPhosphate", kind: "phosphorus", p2o5Percent: 29, efficiencyPercent: 20, needsReview: true },
  ],
  potassium: [
    { id: "potassiumChloride", kind: "potassium", k2oPercent: 60, efficiencyPercent: 70, needsReview: true },
    { id: "potassiumSulfate", kind: "potassium", k2oPercent: 50, efficiencyPercent: 70, needsReview: true },
  ],
};

export function findProduct<K extends ProductKind>(kind: K, id: string): ProductOfKind<K> | undefined {
  const list: ProductOfKind<K>[] = products[kind];
  return list.find((product) => product.id === id);
}
