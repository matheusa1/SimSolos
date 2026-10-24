import { describe, expect, it } from "vitest";

import {
  convertPotassiumToCmolc,
  layerFactor,
  resolveCalciumMagnesium,
  resolveClayBand,
} from "./conversions";
import { renderFormula } from "./trace";
import type { FormulaStep, Interval } from "./types";

describe("convertPotassiumToCmolc", () => {
  it("should convert mg/dm3 to cmolc/dm3 dividing by 390.98", () => {
    const result = convertPotassiumToCmolc(70.38, "mg/dm3");

    expect(result.value).toBeCloseTo(0.18, 4);
    expect(result.value).toBe(70.38 / 390.98);
  });

  it("should record a formula step for the mg/dm3 conversion", () => {
    const result = convertPotassiumToCmolc(70.38, "mg/dm3");

    expect(result.steps).toHaveLength(1);
    const step = result.steps[0] as FormulaStep;
    expect(step.kind).toBe("formula");
    expect(step.key).toBe("conversions.potassium");
    expect(renderFormula(step)).toBe("K⁺ = K / f");
    expect(step.inputs).toEqual([
      { symbol: "K", value: 70.38, unit: "mg/dm3" },
      { symbol: "f", value: 390.98, unit: "none" },
    ]);
    expect(step.result).toEqual({ symbol: "K⁺", value: 70.38 / 390.98, unit: "cmolc/dm3" });
    expect(step.sourceIds).toEqual(["sobral-2015"]);
  });

  it("should pass cmolc/dm3 values through without steps", () => {
    expect(convertPotassiumToCmolc(0.18, "cmolc/dm3")).toEqual({ value: 0.18, steps: [] });
  });
});

describe("resolveCalciumMagnesium", () => {
  const tolerance = 0.1;

  it("should compute the sum from calcium and magnesium", () => {
    const result = resolveCalciumMagnesium({ calcium: 2.1, magnesium: 1 }, tolerance);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value).toEqual({ calcium: 2.1, magnesium: 1, calciumPlusMagnesium: 2.1 + 1 });
    expect(result.steps).toHaveLength(1);
    const step = result.steps[0] as FormulaStep;
    expect(step.key).toBe("conversions.calciumMagnesiumSum");
    expect(renderFormula(step)).toBe("Ca²⁺ + Mg²⁺ = Ca²⁺ + Mg²⁺");
    expect(step.inputs).toEqual([
      { symbol: "Ca²⁺", value: 2.1, unit: "cmolc/dm3" },
      { symbol: "Mg²⁺", value: 1, unit: "cmolc/dm3" },
    ]);
    expect(step.result).toEqual({ symbol: "Ca²⁺ + Mg²⁺", value: 2.1 + 1, unit: "cmolc/dm3" });
    expect(step.sourceIds).toEqual(["teixeira-2017"]);
  });

  it("should derive magnesium from calcium and the sum", () => {
    const result = resolveCalciumMagnesium({ calcium: 2, calciumPlusMagnesium: 3.5 }, tolerance);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value).toEqual({ calcium: 2, magnesium: 1.5, calciumPlusMagnesium: 3.5 });
    const step = result.steps[0] as FormulaStep;
    expect(step.key).toBe("conversions.magnesiumFromSum");
    expect(renderFormula(step)).toBe("Mg²⁺ = (Ca²⁺ + Mg²⁺) − Ca²⁺");
    expect(step.result).toEqual({ symbol: "Mg²⁺", value: 1.5, unit: "cmolc/dm3" });
    expect(step.sourceIds).toEqual(["teixeira-2017"]);
  });

  it("should derive calcium from magnesium and the sum", () => {
    const result = resolveCalciumMagnesium({ magnesium: 1.5, calciumPlusMagnesium: 4 }, tolerance);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value).toEqual({ calcium: 2.5, magnesium: 1.5, calciumPlusMagnesium: 4 });
    const step = result.steps[0] as FormulaStep;
    expect(step.key).toBe("conversions.calciumFromSum");
    expect(renderFormula(step)).toBe("Ca²⁺ = (Ca²⁺ + Mg²⁺) − Mg²⁺");
    expect(step.result).toEqual({ symbol: "Ca²⁺", value: 2.5, unit: "cmolc/dm3" });
  });

  it("should report inconsistency when derived magnesium is negative", () => {
    const result = resolveCalciumMagnesium({ calcium: 4, calciumPlusMagnesium: 3 }, tolerance);

    expect(result).toEqual({
      ok: false,
      reason: "inconsistent",
      informedSum: 3,
      computedSum: 4,
      difference: 1,
      tolerance,
    });
  });

  it("should report inconsistency when derived calcium is negative", () => {
    const result = resolveCalciumMagnesium({ magnesium: 2, calciumPlusMagnesium: 1.5 }, tolerance);

    expect(result).toEqual({
      ok: false,
      reason: "inconsistent",
      informedSum: 1.5,
      computedSum: 2,
      difference: 0.5,
      tolerance,
    });
  });

  it("should report missing fields when only one value is informed", () => {
    expect(resolveCalciumMagnesium({ calcium: 2 }, tolerance)).toEqual({
      ok: false,
      reason: "insufficientData",
      missing: ["magnesium", "calciumPlusMagnesium"],
    });
    expect(resolveCalciumMagnesium({ calciumPlusMagnesium: 3 }, tolerance)).toEqual({
      ok: false,
      reason: "insufficientData",
      missing: ["calcium", "magnesium"],
    });
  });

  it("should report all fields missing when nothing is informed", () => {
    expect(resolveCalciumMagnesium({}, tolerance)).toEqual({
      ok: false,
      reason: "insufficientData",
      missing: ["calcium", "magnesium", "calciumPlusMagnesium"],
    });
  });

  it("should accept all three values when consistent and add a note step", () => {
    const result = resolveCalciumMagnesium(
      { calcium: 2, magnesium: 1, calciumPlusMagnesium: 3.05 },
      tolerance,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value).toEqual({ calcium: 2, magnesium: 1, calciumPlusMagnesium: 3.05 });
    expect(result.steps).toHaveLength(1);
    const step = result.steps[0];
    expect(step?.kind).toBe("note");
    expect(step?.key).toBe("conversions.calciumMagnesiumConsistent");
    if (step?.kind !== "note") return;
    expect(step.params?.tolerance).toBe(tolerance);
    expect(step.params?.difference).toBeCloseTo(0.05, 10);
  });

  it("should treat a difference equal to the tolerance as consistent despite floating point", () => {
    const result = resolveCalciumMagnesium(
      { calcium: 2.1, magnesium: 1.0, calciumPlusMagnesium: 3.2 },
      tolerance,
    );

    expect(result.ok).toBe(true);
  });

  it("should report inconsistency when the difference exceeds the tolerance", () => {
    const result = resolveCalciumMagnesium(
      { calcium: 2, magnesium: 1, calciumPlusMagnesium: 3.5 },
      tolerance,
    );

    expect(result).toEqual({
      ok: false,
      reason: "inconsistent",
      informedSum: 3.5,
      computedSum: 3,
      difference: 0.5,
      tolerance,
    });
  });
});

describe("resolveClayBand", () => {
  const bands: Array<{ key: "b1" | "b2" | "b3" | "b4"; interval: Interval }> = [
    { key: "b1", interval: { min: null, max: 15 } },
    { key: "b2", interval: { min: 15, max: 35 } },
    { key: "b3", interval: { min: 35, max: 60 } },
    { key: "b4", interval: { min: 60, max: null } },
  ];

  it("should include the upper bound in the band", () => {
    expect(resolveClayBand(15, bands)).toBe("b1");
    expect(resolveClayBand(60, bands)).toBe("b3");
  });

  it("should exclude the lower bound from the band", () => {
    expect(resolveClayBand(15.0001, bands)).toBe("b2");
    expect(resolveClayBand(61, bands)).toBe("b4");
  });

  it("should match unbounded ends", () => {
    expect(resolveClayBand(0, bands)).toBe("b1");
    expect(resolveClayBand(100, bands)).toBe("b4");
  });

  it("should return null when no band matches", () => {
    const bounded: Array<{ key: "mid"; interval: Interval }> = [
      { key: "mid", interval: { min: 15, max: 35 } },
    ];

    expect(resolveClayBand(15, bounded)).toBeNull();
    expect(resolveClayBand(35.5, bounded)).toBeNull();
    expect(resolveClayBand(35, bounded)).toBe("mid");
  });
});

describe("layerFactor", () => {
  it("should be 1 for the 20 cm reference layer", () => {
    expect(layerFactor(20).value).toBe(1);
  });

  it("should be 2 for a 40 cm layer", () => {
    expect(layerFactor(40).value).toBe(2);
  });

  it("should record a formula step for the layer factor", () => {
    const { steps } = layerFactor(40);

    expect(steps).toHaveLength(1);
    const step = steps[0] as FormulaStep;
    expect(step.key).toBe("conversions.layerFactor");
    expect(renderFormula(step)).toBe("f_p = p / p₀");
    expect(step.inputs).toEqual([
      { symbol: "p", value: 40, unit: "cm" },
      { symbol: "p₀", value: 20, unit: "cm" },
    ]);
    expect(step.result).toEqual({ symbol: "f_p", value: 2, unit: "none" });
    expect(step.sourceIds).toEqual(["pauletti-motta-2019"]);
  });
});
