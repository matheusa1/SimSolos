import { findProduct, parameters, type ProductKind, type ProductOfKind } from "@/reference-data";

/** Initial values the client uses to prefill the shared simulation fields. */
export const simulationDefaults = {
  depthCm: parameters.liming.referenceDepthCm,
  targetBaseSaturation: parameters.liming.defaultTargetBaseSaturation,
  nutrientTargets: parameters.nutrientTargets.byClayBand,
};

const NON_EDITABLE_KEYS: ReadonlySet<string> = new Set(["id", "kind", "needsReview"]);

/** Editable parameters of a catalog product (everything but its identity and review flag). */
export type DefaultProductParams<K extends ProductKind> = Omit<ProductOfKind<K>, "id" | "kind" | "needsReview">;

/** Catalog values of a product, used to prefill its editable fields; undefined if not in the catalog. */
export function defaultProductParams<K extends ProductKind>(
  kind: K,
  id: string,
): DefaultProductParams<K> | undefined {
  const product = findProduct(kind, id);
  if (!product) return undefined;
  const params = Object.entries(product).filter(([key]) => !NON_EDITABLE_KEYS.has(key));
  return Object.fromEntries(params) as DefaultProductParams<K>;
}
