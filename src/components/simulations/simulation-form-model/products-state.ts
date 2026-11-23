import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate, formatNumber } from "@/lib/format";
import { products, type ProductKind } from "@/reference-data";
import { MAX_SIMULATION_PRODUCTS, MIN_SIMULATION_PRODUCTS } from "@/server/schemas/simulations";
import { defaultProductParams } from "@/server/simulations/defaults";
import type { FormValues, ProductOption, ProductParamField, ProductsState } from "./types";

const { common, simulations } = ptBR;

const percentUnit = common.units.percent;

const PRODUCT_PARAM_NAMES: Record<ProductKind, readonly string[]> = {
  phosphorus: ["p2o5Percent", "efficiencyPercent"],
  potassium: ["k2oPercent", "efficiencyPercent"],
  lime: ["prnt", "caoPercent", "mgoPercent"],
  gypsum: ["calciumPercent", "sulfurPercent"],
};

/** Optional price (R$/t) typed per product; not an editable catalog param. */
export const PRICE_FIELD = "pricePerTon";

export function stringify(value: number): string {
  return formatNumber(value, "none");
}

export function productLabel(id: string): string {
  const labels: Record<string, string> = common.products;
  return labels[id] ?? id;
}

export function productOptions(kind: ProductKind): ProductOption[] {
  return products[kind].map((product) => ({ id: product.id, label: productLabel(product.id) }));
}

export function productParamFields(kind: ProductKind): ProductParamField[] {
  const labels: Record<string, string> = simulations.productParams;
  return PRODUCT_PARAM_NAMES[kind].map((name) => ({ name, label: labels[name] ?? name, unit: percentUnit }));
}

/** Catalog values of the product as pt-BR strings (comma decimals), plus the empty price. */
export function defaultParamValues(kind: ProductKind, id: string): FormValues {
  const params: Record<string, number> = defaultProductParams(kind, id) ?? {};
  const catalog = PRODUCT_PARAM_NAMES[kind].map((name) => [name, stringify(params[name] ?? 0)]);
  return { ...Object.fromEntries(catalog), [PRICE_FIELD]: "" };
}

/** All catalog products prefilled; only the first one starts checked. */
export function initialProductsState(kind: ProductKind): ProductsState {
  return Object.fromEntries(
    products[kind].map((product, index) => [
      product.id,
      { checked: index === 0, params: defaultParamValues(kind, product.id) },
    ]),
  );
}

export function checkedProductIds(kind: ProductKind, state: ProductsState): string[] {
  return products[kind].map((product) => product.id).filter((id) => state[id]?.checked);
}

/** Checking keeps at most the maximum; unchecking keeps at least the minimum. */
export function canToggleProduct(kind: ProductKind, state: ProductsState, id: string): boolean {
  const count = checkedProductIds(kind, state).length;
  if (state[id]?.checked) return count > MIN_SIMULATION_PRODUCTS;
  return count < MAX_SIMULATION_PRODUCTS;
}

export function toggleProduct(kind: ProductKind, state: ProductsState, id: string, checked: boolean): ProductsState {
  const entry = state[id];
  if (!entry || entry.checked === checked || !canToggleProduct(kind, state, id)) return state;
  return { ...state, [id]: { ...entry, checked } };
}

export function updateProductParam(state: ProductsState, id: string, name: string, value: string): ProductsState {
  const entry = state[id];
  if (!entry) return state;
  return { ...state, [id]: { ...entry, params: { ...entry.params, [name]: value } } };
}

export function restoreProductDefaults(kind: ProductKind, state: ProductsState, id: string): ProductsState {
  const entry = state[id];
  if (!entry) return state;
  return { ...state, [id]: { ...entry, params: { ...defaultParamValues(kind, id), [PRICE_FIELD]: entry.params[PRICE_FIELD] ?? "" } } };
}

export function productsHint(): string {
  return fillTemplate(simulations.products.hint, { min: MIN_SIMULATION_PRODUCTS, max: MAX_SIMULATION_PRODUCTS });
}
