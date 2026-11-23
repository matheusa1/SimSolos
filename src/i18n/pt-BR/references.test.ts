import { describe, expect, it } from "vitest";
import { calculationRules } from "@/reference-data/calculation-rules";
import type { CalculationRuleId } from "@/reference-data/types";
import { references } from "./references";

/** Exhaustive record: adding a CalculationRuleId without listing it here is a type error. */
const allRuleIds: Record<CalculationRuleId, true> = {
  baseSum: true,
  effectiveCec: true,
  potentialCec: true,
  baseSaturation: true,
  aluminumSaturation: true,
  potassiumConversion: true,
  calciumMagnesiumDerivation: true,
  limingRequirement: true,
  limingSupply: true,
  limingScenario: true,
  phosphorusRaise: true,
  potassiumRaise: true,
  gypsumRequirement: true,
  gypsumRequirementCec: true,
  gypsumCriteria: true,
};

describe("references i18n", () => {
  it("has a non-empty label for every CalculationRuleId", () => {
    const labels: Record<string, string> = references.calculationRules;
    for (const id of Object.keys(allRuleIds)) {
      expect(labels[id]).toBeTruthy();
    }
  });

  it("has a label for every rule in the calculationRules catalog", () => {
    for (const rule of calculationRules) {
      expect(references.calculationRules[rule.id]).toBeTruthy();
    }
  });
});
