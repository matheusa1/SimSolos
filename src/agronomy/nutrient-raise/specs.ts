import {
  K_TO_K2O,
  P_KG_HA_PER_MG_DM3_PER_CM,
  P_TO_P2O5,
  POTASSIUM_MOLAR_MASS,
} from "../constants";
import type { Unit } from "../types";

export const SOURCE_IDS = ["pauletti-motta-2019", "sobral-2015"];

export const DOSE_SYMBOL = "dose";
export const CONCENTRATION_SYMBOL = "conc";
export const EFFICIENCY_SYMBOL = "efic";
export const DEPTH_SYMBOL = "p";
export const CONCENTRATION_FRACTION = `({${CONCENTRATION_SYMBOL}} / 100)`;
export const EFFICIENCY_FRACTION = `({${EFFICIENCY_SYMBOL}} / 100)`;

/** Describes how a nutrient is named, measured and converted in the audit trail. */
export type NutrientSpec = {
  keyPrefix: string;
  soilUnit: Unit;
  symbols: {
    level: string;
    target: string;
    deficit: string;
    element: string;
    oxide: string;
    elementFactor: string;
    oxideFactor: string;
    after: string;
  };
  /** kg/ha of element per soil unit per cm of layer. */
  elementFactor: number;
  /** Mass factor converting element to oxide. */
  oxideFactor: number;
};

export const PHOSPHORUS: NutrientSpec = {
  keyPrefix: "phosphorus",
  soilUnit: "mg/dm3",
  symbols: {
    level: "P",
    target: "P_meta",
    deficit: "ΔP",
    element: "P",
    oxide: "P₂O₅",
    elementFactor: "c_P",
    oxideFactor: "f_P₂O₅",
    after: "P'",
  },
  elementFactor: P_KG_HA_PER_MG_DM3_PER_CM,
  oxideFactor: P_TO_P2O5,
};

/**
 * c_K: kg of K per hectare per cmolc/dm³ per cm of layer. 1 cmolc/dm³ = 0.01 mol of K⁺ per dm³
 * and a 1 cm layer over 1 ha holds 1e5 dm³, so 0.01 × 39.098 g × 1e5 = 39.098 kg.
 */
export const POTASSIUM: NutrientSpec = {
  keyPrefix: "potassium",
  soilUnit: "cmolc/dm3",
  symbols: {
    level: "K",
    target: "K_meta",
    deficit: "ΔK",
    element: "K",
    oxide: "K₂O",
    elementFactor: "c_K",
    oxideFactor: "f_K₂O",
    after: "K'",
  },
  elementFactor: POTASSIUM_MOLAR_MASS,
  oxideFactor: K_TO_K2O,
};
