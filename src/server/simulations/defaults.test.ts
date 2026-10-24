import { describe, expect, it } from "vitest";
import { parameters } from "@/reference-data";
import { defaultProductParams, simulationDefaults } from "./defaults";

describe("simulationDefaults", () => {
  it("should expose the reference depth, target base saturation and nutrient targets", () => {
    expect(simulationDefaults).toEqual({
      depthCm: 20,
      targetBaseSaturation: 70,
      nutrientTargets: parameters.nutrientTargets.byClayBand,
    });
  });
});

describe("defaultProductParams", () => {
  it("should return the catalog lime parameters", () => {
    expect(defaultProductParams("lime", "dolomiticLime")).toEqual({ prnt: 85, caoPercent: 30, mgoPercent: 18 });
  });

  it("should return the catalog gypsum parameters", () => {
    expect(defaultProductParams("gypsum", "highPurityGypsum")).toEqual({ calciumPercent: 20, sulfurPercent: 16 });
  });

  it("should return the catalog phosphorus source parameters", () => {
    expect(defaultProductParams("phosphorus", "reactiveRockPhosphate")).toEqual({
      p2o5Percent: 29,
      efficiencyPercent: 20,
    });
  });

  it("should return the catalog potassium source parameters", () => {
    expect(defaultProductParams("potassium", "potassiumChloride")).toEqual({ k2oPercent: 60, efficiencyPercent: 70 });
  });

  it("should return undefined for a product outside the catalog of that kind", () => {
    expect(defaultProductParams("lime", "potassiumChloride")).toBeUndefined();
  });
});
