import { POTASSIUM_MG_PER_CMOLC } from "../constants";
import { formulaStep, traced } from "../trace";
import type { Traced } from "../types";

export type PotassiumUnit = "cmolc/dm3" | "mg/dm3";

export function convertPotassiumToCmolc(value: number, unit: PotassiumUnit): Traced<number> {
  if (unit === "cmolc/dm3") {
    return traced(value, []);
  }

  const converted = value / POTASSIUM_MG_PER_CMOLC;
  return traced(converted, [
    formulaStep({
      key: "conversions.potassium",
      expression: "{K} / {f}",
      inputs: [
        { symbol: "K", value, unit: "mg/dm3" },
        { symbol: "f", value: POTASSIUM_MG_PER_CMOLC, unit: "none" },
      ],
      result: { symbol: "K⁺", value: converted, unit: "cmolc/dm3" },
      sourceIds: ["sobral-2015"],
    }),
  ]);
}
