import type { GypsumMethod } from "@/reference-data";

export type GypsumProductParameters = { calciumPercent: number; sulfurPercent: number };
/** Subsoil (20–40 cm) data: cations in cmolc/dm³, aluminum saturation in %. */
export type SubsoilData = {
  calcium?: number;
  magnesium?: number;
  potassium?: number;
  aluminum?: number;
  aluminumSaturation?: number;
};
/** The cations that make up the effective CEC (CTCe). */
export type CecSubsoilData = SubsoilData & Required<Pick<SubsoilData, "calcium" | "magnesium" | "potassium" | "aluminum">>;
export type GypsumTrigger = "lowCalcium" | "highAluminum" | "highAluminumSaturation";
export type ClayMethod = Extract<GypsumMethod, "clay50" | "clay60">;
export type GypsumInput = { product: GypsumProductParameters } & (
  | { method: ClayMethod; clayPercent: number; subsoil?: SubsoilData }
  | { method: "calciumCec"; subsoil: CecSubsoilData }
);
export type GypsumCriteria = { evaluated: boolean; indicated: boolean | null; triggers: GypsumTrigger[] };
export type CalciumSaturation = { percent: number; thresholdPercent: number; below: boolean };
export type GypsumResult = {
  /** NG for the reference gypsum, kg/ha */
  requirementKgHa: number;
  /** NG adjusted to the product purity, kg/ha */
  doseKgHa: number;
  calciumKgHa: number;
  sulfurKgHa: number;
  /** Informative, only for the calcium saturation method; null when it does not apply. */
  calciumSaturation: CalciumSaturation | null;
  /** Informative only: the dose is always calculated and the user decides. */
  criteria: GypsumCriteria;
};
