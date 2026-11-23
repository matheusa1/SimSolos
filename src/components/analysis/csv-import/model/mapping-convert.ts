import type { MappingElement, MappingUnit } from "./mapping-types";

const ORGANIC_ELEMENTS: readonly MappingElement[] = ["carbon", "organicMatter"];
const TEXTURE_ELEMENTS: readonly MappingElement[] = ["clayPercent", "sandPercent", "siltPercent"];

/** Converts a CSV value to the unit the form uses; no rounding is applied. */
export function convertToFormUnit(element: MappingElement, unit: MappingUnit, value: number): number {
  if (unit === "mmolc/dm3") return value / 10;
  if (unit === "g/kg" && TEXTURE_ELEMENTS.includes(element)) return value / 10;
  // Simplification: g/kg is treated as g/dm3 (soil density ~ 1) for carbon and organic matter.
  if (unit === "percent" && ORGANIC_ELEMENTS.includes(element)) return value * 10;
  return value;
}

export function potassiumFormUnit(unit: MappingUnit): "cmolc/dm3" | "mg/dm3" {
  return unit === "mg/dm3" ? "mg/dm3" : "cmolc/dm3";
}
