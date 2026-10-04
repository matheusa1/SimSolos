import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate, formatNumber } from "@/lib/format";
import { clayBands, products, type ClayBandKey, type ProductKind } from "@/reference-data";
import type { FieldErrors } from "@/server/schemas/parse";
import { MAX_SIMULATION_PRODUCTS, MIN_SIMULATION_PRODUCTS } from "@/server/schemas/simulations";
import { defaultProductParams, simulationDefaults } from "@/server/simulations/defaults";

const { common, simulations } = ptBR;

/** Raw form values, kept exactly as typed; the server parses comma decimals. */
export type FormValues = Record<string, string>;

export type ProductEntry = { checked: boolean; params: FormValues };

/** Every catalog product of the kind, keyed by id; unchecked products keep their edits. */
export type ProductsState = Record<string, ProductEntry>;

export type ProductOption = { id: string; label: string };

export type ProductParamField = { name: string; label: string; unit: string };

export const CLAY_BAND_FIELD = "clayBand";

const percentUnit = common.units.percent;

const PRODUCT_PARAM_NAMES: Record<ProductKind, readonly string[]> = {
  phosphorus: ["p2o5Percent", "efficiencyPercent"],
  potassium: ["k2oPercent", "efficiencyPercent"],
  lime: ["prnt", "caoPercent", "mgoPercent"],
  gypsum: ["calciumPercent", "sulfurPercent"],
};

function stringify(value: number): string {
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

/** Catalog values of the product as pt-BR strings (comma decimals), ready for the inputs. */
export function defaultParamValues(kind: ProductKind, id: string): FormValues {
  const params: Record<string, number> = defaultProductParams(kind, id) ?? {};
  return Object.fromEntries(PRODUCT_PARAM_NAMES[kind].map((name) => [name, stringify(params[name] ?? 0)]));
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
  return { ...state, [id]: { ...entry, params: defaultParamValues(kind, id) } };
}

export function productsHint(): string {
  return fillTemplate(simulations.products.hint, { min: MIN_SIMULATION_PRODUCTS, max: MAX_SIMULATION_PRODUCTS });
}

function isClayBand(value: string): value is ClayBandKey {
  return clayBands.some((band) => band.key === value);
}

/** Reference target prefilled when the clay band changes (P in mg/dm³, K in cmolc/dm³). */
function targetForClayBand(kind: ProductKind, band: ClayBandKey): string | undefined {
  const target = simulationDefaults.nutrientTargets[band];
  if (kind === "phosphorus") return stringify(target.phosphorusMgDm3);
  if (kind === "potassium") return stringify(target.potassiumCmolcDm3);
  return undefined;
}

/** Sets a field; choosing a clay band also prefills the target, which stays editable. */
export function applyFieldChange(kind: ProductKind, values: FormValues, name: string, value: string): FormValues {
  const next = { ...values, [name]: value };
  if (name !== CLAY_BAND_FIELD || !isClayBand(value)) return next;
  const target = targetForClayBand(kind, value);
  if (target === undefined) return next;
  return { ...next, target };
}

export function clayBandOptions() {
  return clayBands.map((band) => ({ value: band.key, label: common.clayBands[band.key] }));
}

export function potassiumUnitOptions() {
  return [
    { value: "cmolc/dm3", label: common.units["cmolc/dm3"] },
    { value: "mg/dm3", label: common.units["mg/dm3"] },
  ];
}

/** Initial values of the shared (non-product) fields of each simulation. */
export function initialFormValues(kind: ProductKind): FormValues {
  const depthCm = stringify(simulationDefaults.depthCm);
  const byKind: Record<ProductKind, FormValues> = {
    phosphorus: { current: "", clayBand: "", target: "", depthCm },
    potassium: { current: "", potassiumUnit: "cmolc/dm3", clayBand: "", target: "", depthCm },
    lime: {
      baseSaturation: "",
      targetBaseSaturation: stringify(simulationDefaults.targetBaseSaturation),
      potentialCec: "",
      depthCm,
    },
    gypsum: { clayPercent: "", subsoilCalcium: "", subsoilAluminum: "", subsoilAluminumSaturation: "" },
  };
  return byKind[kind];
}

/** Payload sent to the server action; the clay band only prefills the target and is not sent. */
export function buildPayload(kind: ProductKind, values: FormValues, state: ProductsState) {
  const productIds = checkedProductIds(kind, state);
  const fields = Object.fromEntries(Object.entries(values).filter(([name]) => name !== CLAY_BAND_FIELD));
  const productsPayload = productIds.map((productId) => ({ productId, ...state[productId]?.params }));
  return { productIds, raw: { ...fields, products: productsPayload } };
}

/** Errors of a server-side field path ("target", "products.1.prnt"). */
export function errorsAt(fieldErrors: FieldErrors, path: string): string[] | undefined {
  return fieldErrors[path];
}

/** Product errors are keyed by the product position in the submitted list. */
export function productErrorPath(submittedIds: readonly string[], productId: string, name: string): string {
  return `products.${submittedIds.indexOf(productId)}.${name}`;
}

const PRODUCT_FIELD_PATH = /^products\.\d+\.(?!productId$)[^.]+$/;

/** Messages not tied to a visible field (list size, unknown or repeated product, structural). */
function generalMessages(fieldErrors: FieldErrors, fieldNames: readonly string[]): string[] {
  const visible = new Set(fieldNames);
  const general = Object.entries(fieldErrors)
    .filter(([path]) => !visible.has(path) && !PRODUCT_FIELD_PATH.test(path))
    .flatMap(([, messages]) => messages);
  return Array.from(new Set(general));
}

export type ErrorSummary = { fieldsText: string | null; messages: string[] };

/** Summary of a failed submission; field names are the keys of the form values. */
export function errorSummary(fieldErrors: FieldErrors, values: FormValues): ErrorSummary | null {
  const fieldNames = Object.keys(values);
  const paths = Object.keys(fieldErrors);
  if (paths.length === 0) return null;
  const fieldCount = paths.filter((path) => fieldNames.includes(path) || PRODUCT_FIELD_PATH.test(path)).length;
  return { fieldsText: fieldsText(fieldCount), messages: generalMessages(fieldErrors, fieldNames) };
}

function fieldsText(count: number): string | null {
  if (count === 0) return null;
  if (count === 1) return simulations.errors.fieldsOne;
  return fillTemplate(simulations.errors.fieldsMany, { count });
}
