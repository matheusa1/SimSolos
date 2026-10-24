import type { ClassificationRequest } from "@/agronomy/classification";
import type { CalciumMagnesium } from "@/agronomy/conversions";
import type { Indicators } from "@/agronomy/indicators";
import type { AttributeKey } from "@/reference-data";
import type { AnalysisInput } from "@/server/schemas/analysis";
import type { SoilSummary } from "./types";

function optionalTexture(input: AnalysisInput): Pick<SoilSummary, "clayPercent" | "sandPercent" | "siltPercent"> {
  return {
    ...(input.clayPercent !== undefined && { clayPercent: input.clayPercent }),
    ...(input.sandPercent !== undefined && { sandPercent: input.sandPercent }),
    ...(input.siltPercent !== undefined && { siltPercent: input.siltPercent }),
  };
}

export function soilSummary(input: AnalysisInput, cations: CalciumMagnesium, potassium: number): SoilSummary {
  return {
    clayBand: input.clayBand,
    ...optionalTexture(input),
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
