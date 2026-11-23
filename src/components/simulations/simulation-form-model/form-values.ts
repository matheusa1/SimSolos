import { ptBR } from "@/i18n/pt-BR";
import {
  clayBands,
  DEFAULT_GYPSUM_METHOD,
  gypsumMethods,
  type ClayBandKey,
  type GypsumMethod,
  type ProductKind,
} from "@/reference-data";
import { simulationDefaults } from "@/server/simulations/defaults";
import { checkedProductIds, stringify } from "./products-state";
import type { FormValues, ProductsState } from "./types";

const { common } = ptBR;

export const CLAY_BAND_FIELD = "clayBand";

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

export const GYPSUM_METHOD_FIELD = "method";

export function gypsumMethodOptions() {
  return gypsumMethods.map((method) => ({ value: method, label: ptBR.simulations.gypsumMethods[method].label }));
}

/** The method currently picked in the gypsum form; falls back to the default for unknown values. */
export function selectedGypsumMethod(values: FormValues): GypsumMethod {
  return gypsumMethods.find((method) => method === values[GYPSUM_METHOD_FIELD]) ?? DEFAULT_GYPSUM_METHOD;
}

/** What the gypsum form shows for the picked method: its explanation, the subsoil hint and which fields are mandatory. */
export function gypsumFormView(values: FormValues) {
  const method = selectedGypsumMethod(values);
  const isCec = method === "calciumCec";
  const { fields, gypsumMethods: methods } = ptBR.simulations;
  return {
    isCec,
    methodHint: methods[method].description,
    subsoilHint: isCec ? fields.subsoilHintCec : fields.subsoilHint,
  };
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
    gypsum: {
      method: DEFAULT_GYPSUM_METHOD,
      clayPercent: "",
      subsoilCalcium: "",
      subsoilMagnesium: "",
      subsoilPotassium: "",
      subsoilAluminum: "",
      subsoilAluminumSaturation: "",
    },
  };
  return byKind[kind];
}

/** Payload sent to the server action; the clay band only prefills the target and is not sent. */
export function buildPayload(kind: ProductKind, values: FormValues, state: ProductsState) {
  const productIds = checkedProductIds(kind, state);
  const fields = Object.fromEntries(Object.entries(values).filter(([name]) => name !== CLAY_BAND_FIELD));
  const productsPayload = productIds.map((productId): FormValues => ({ productId, ...state[productId]?.params }));
  return { productIds, raw: { ...fields, products: productsPayload } };
}
