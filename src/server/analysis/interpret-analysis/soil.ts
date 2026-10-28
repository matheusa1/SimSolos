import { clayBandOf, type ClassificationRequest } from "@/agronomy/classification";
import type { CalciumMagnesium } from "@/agronomy/conversions";
import type { Indicators } from "@/agronomy/indicators";
import { formulaStep } from "@/agronomy/trace";
import type { CalculationStep } from "@/agronomy/types";
import type { AttributeKey } from "@/reference-data";
import type { AnalysisInput } from "@/server/schemas/analysis";
import type { SoilSummary } from "./types";

function calculatedTexture(input: AnalysisInput): Pick<SoilSummary, "clayBand" | "clayPercent" | "sandPercent" | "siltPercent"> {
  const clayPercent = 100 - input.sandPercent - input.siltPercent;
  const clayBand = clayBandOf(clayPercent);
  if (clayBand === null) throw new Error("Calculated clay percentage is outside the supported bands");
  return { clayBand, clayPercent, sandPercent: input.sandPercent, siltPercent: input.siltPercent };
}

/** Makes the sand/silt-derived clay calculation auditable in the result memory. */
export function clayCalculationStep(input: AnalysisInput): CalculationStep {
  const texture = calculatedTexture(input);
  return formulaStep({
    key: "conversions.clayFromTexture",
    expression: "100 − {areia} − {silte}",
    inputs: [
      { symbol: "areia", value: input.sandPercent, unit: "percent" },
      { symbol: "silte", value: input.siltPercent, unit: "percent" },
    ],
    result: { symbol: "argila", value: texture.clayPercent, unit: "percent" },
  });
}

export function soilSummary(input: AnalysisInput, cations: CalciumMagnesium, potassium: number): SoilSummary {
  return {
    ...calculatedTexture(input),
    phosphorus: input.phosphorus,
    carbon: input.carbon,
    phCaCl2: input.phCaCl2,
    aluminum: input.aluminum,
    potentialAcidity: input.potentialAcidity,
    calcium: cations.calcium,
    magnesium: cations.magnesium,
    calciumPlusMagnesium: cations.calciumPlusMagnesium,
    potassium,
  };
}

export const optionalRequest = (
  attribute: AttributeKey,
  value: number | null | undefined,
): ClassificationRequest[] => (value === null || value === undefined ? [] : [{ attribute, value }]);

export function classificationRequests(soil: SoilSummary, indicators: Indicators): ClassificationRequest[] {
  return [
    { attribute: "phCaCl2", value: soil.phCaCl2, method: "cacl2" },
    { attribute: "phosphorus", value: soil.phosphorus, clayBand: soil.clayBand },
    { attribute: "potassium", value: soil.potassium },
    { attribute: "calcium", value: soil.calcium },
    { attribute: "magnesium", value: soil.magnesium },
    { attribute: "carbon", value: soil.carbon },
    { attribute: "aluminum", value: soil.aluminum },
    { attribute: "potentialAcidity", value: soil.potentialAcidity },
    ...optionalRequest("baseSaturation", indicators.baseSaturation),
    ...optionalRequest("aluminumSaturation", indicators.aluminumSaturation),
    ...optionalRequest("clay", soil.clayPercent),
    ...optionalRequest("sand", soil.sandPercent),
    ...optionalRequest("silt", soil.siltPercent),
  ];
}
