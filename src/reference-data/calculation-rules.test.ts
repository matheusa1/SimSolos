import { describe, expect, it } from "vitest";
import { calculationRules } from "./calculation-rules";
import { sources } from "./sources";
import type { CalculationRuleId } from "./types";

const allIds: CalculationRuleId[] = [
  "baseSum",
  "effectiveCec",
  "potentialCec",
  "baseSaturation",
  "aluminumSaturation",
  "potassiumConversion",
  "calciumMagnesiumDerivation",
  "limingRequirement",
  "limingSupply",
  "limingScenario",
  "phosphorusRaise",
  "potassiumRaise",
  "gypsumRequirement",
  "gypsumRequirementCec",
  "gypsumCriteria",
];

const ruleById = (id: CalculationRuleId) => calculationRules.find((rule) => rule.id === id);

describe("calculationRules", () => {
  it("should contain every calculation rule id exactly once", () => {
    expect(calculationRules.map((rule) => rule.id).sort()).toEqual([...allIds].sort());
  });

  it("should reference only known sources", () => {
    for (const rule of calculationRules) {
      expect(rule.sourceIds.length).toBeGreaterThan(0);
      for (const sourceId of rule.sourceIds) expect(sources).toHaveProperty(sourceId);
    }
  });

  it("should give every rule a non-empty formula", () => {
    for (const rule of calculationRules) expect(rule.formula.trim().length).toBeGreaterThan(0);
  });

  it("should not flag pure stoichiometric rules for review", () => {
    const stoichiometric: CalculationRuleId[] = [
      "baseSum",
      "effectiveCec",
      "potentialCec",
      "baseSaturation",
      "aluminumSaturation",
      "potassiumConversion",
      "calciumMagnesiumDerivation",
    ];
    for (const rule of calculationRules) {
      expect(rule.needsReview).toBe(!stoichiometric.includes(rule.id));
    }
  });

  it("should tie the liming supply to the reactive fraction assumption", () => {
    expect(ruleById("limingSupply")?.assumptionKey).toBe("limingReactiveFraction");
  });

  it("should cite the expected sources per group", () => {
    expect(ruleById("baseSum")?.sourceIds).toEqual(["teixeira-2017", "pauletti-motta-2019"]);
    expect(ruleById("limingRequirement")?.sourceIds).toEqual(["pauletti-motta-2019"]);
    expect(ruleById("phosphorusRaise")?.sourceIds).toEqual(["pauletti-motta-2019", "sobral-2015"]);
    expect(ruleById("gypsumCriteria")?.sourceIds).toEqual(["sousa-lobato-2004", "brasil-lima-cravo-2020"]);
    expect(ruleById("potassiumConversion")?.sourceIds).toEqual(["sobral-2015"]);
  });
});
