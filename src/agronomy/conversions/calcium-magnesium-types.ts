import type { CalculationStep, Operand } from "../types";

export type CalciumMagnesiumField = "calcium" | "magnesium" | "calciumPlusMagnesium";

export type CalciumMagnesiumInput = {
  calcium?: number;
  magnesium?: number;
  calciumPlusMagnesium?: number;
};

export type CalciumMagnesium = {
  calcium: number;
  magnesium: number;
  calciumPlusMagnesium: number;
};

export type CalciumMagnesiumResolution =
  | { ok: true; value: CalciumMagnesium; steps: CalculationStep[] }
  | { ok: false; reason: "insufficientData"; missing: CalciumMagnesiumField[] }
  | {
      ok: false;
      reason: "inconsistent";
      informedSum: number;
      computedSum: number;
      difference: number;
      tolerance: number;
    };

export const CALCIUM_MAGNESIUM_SOURCES = ["teixeira-2017"];
export const CALCIUM_SYMBOL = "Ca²⁺";
export const MAGNESIUM_SYMBOL = "Mg²⁺";
export const SUM_SYMBOL = "Ca²⁺ + Mg²⁺";
/** Absorbs floating point noise when comparing a difference against the tolerance. */
export const TOLERANCE_EPSILON = 1e-9;

export function cmolc(symbol: string, value: number): Operand {
  return { symbol, value, unit: "cmolc/dm3" };
}

export const CALCIUM_MAGNESIUM_FIELDS: CalciumMagnesiumField[] = [
  "calcium",
  "magnesium",
  "calciumPlusMagnesium",
];
