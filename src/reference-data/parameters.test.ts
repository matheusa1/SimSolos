import { describe, expect, it } from "vitest";
import { clayBands } from "./clay-bands";
import { parameters } from "./parameters";
import { sources } from "./sources";

describe("parameters", () => {
  it("should reference only known sources", () => {
    const sourceIds = [
      ...parameters.liming.sourceIds,
      ...parameters.nutrientTargets.sourceIds,
      ...parameters.gypsum.sourceIds,
      ...parameters.organicMatterToCarbon.sourceIds,
    ];
    for (const sourceId of sourceIds) expect(sources).toHaveProperty(sourceId);
  });

  it("CA07: should convert organic matter to carbon with the Van Bemmelen factor 1.724", () => {
    expect(parameters.organicMatterToCarbon).toEqual({
      divisor: 1.724,
      sourceIds: ["teixeira-2017"],
      needsReview: false,
    });
  });

  it("should define liming for a 20 cm layer targeting 70 percent base saturation", () => {
    expect(parameters.liming).toMatchObject({ referenceDepthCm: 20, defaultTargetBaseSaturation: 70, needsReview: true });
  });

  it("should tolerate 0.1 cmolc/dm3 when checking calcium and magnesium consistency", () => {
    expect(parameters.calciumMagnesiumTolerance).toEqual({ cmolcDm3: 0.1, needsReview: true });
  });

  it("should define phosphorus and potassium targets for every clay band", () => {
    for (const band of clayBands) {
      const target = parameters.nutrientTargets.byClayBand[band.key];
      expect(target.phosphorusMgDm3).toBeGreaterThan(0);
      expect(target.potassiumCmolcDm3).toBeGreaterThan(0);
    }
    expect(parameters.nutrientTargets.byClayBand.lte15).toEqual({ phosphorusMgDm3: 22, potassiumCmolcDm3: 0.3 });
    expect(parameters.nutrientTargets.byClayBand.gt60).toEqual({ phosphorusMgDm3: 5, potassiumCmolcDm3: 0.3 });
    expect(parameters.nutrientTargets.needsReview).toBe(true);
  });

  it("should define gypsum requirement factors and subsoil criteria", () => {
    expect(parameters.gypsum).toMatchObject({
      clayFactorsKgHaPerPercent: { clay50: 50, clay60: 60 },
      calciumSaturation: { targetFraction: 0.6, factorTHaPerCmolc: 6.4 },
      referenceCalciumPercent: 17,
      subsoilCriteria: { calciumBelowCmolcDm3: 0.5, aluminumAboveCmolcDm3: 0.5, aluminumSaturationAbovePercent: 20 },
      sourceIds: ["sousa-lobato-2004", "brasil-lima-cravo-2020"],
      needsReview: true,
    });
  });
});
