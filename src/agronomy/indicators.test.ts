import { describe, expect, it } from "vitest";

import { computeIndicators, type IndicatorInput } from "./indicators";
import { renderFormula } from "./trace";
import type { CalculationStep, FormulaStep } from "./types";

const acceptanceInput: IndicatorInput = {
  calcium: 2.1,
  magnesium: 1.0,
  potassium: 0.18,
  aluminum: 0.45,
  potentialAcidity: 6.2,
};

const SOURCES = ["teixeira-2017", "pauletti-motta-2019"];

function formulaSteps(steps: CalculationStep[]): FormulaStep[] {
  return steps.filter((step): step is FormulaStep => step.kind === "formula");
}

function formulaStepByKey(steps: CalculationStep[], key: string): FormulaStep {
  const step = formulaSteps(steps).find((candidate) => candidate.key === key);
  if (!step) throw new Error(`formula step ${key} not found`);
  return step;
}

describe("computeIndicators", () => {
  it("should compute base sum, effective and potential CEC for the acceptance case", () => {
    const { value } = computeIndicators(acceptanceInput);

    expect(value.baseSum).toBeCloseTo(3.28, 10);
    expect(value.effectiveCec).toBeCloseTo(3.73, 10);
    expect(value.potentialCec).toBeCloseTo(9.48, 10);
  });

  it("should compute base and aluminum saturation for the acceptance case", () => {
    const { value } = computeIndicators(acceptanceInput);

    expect(value.baseSaturation).toBeCloseTo(34.6, 1);
    expect(value.baseSaturation).toBeCloseTo(34.599, 3);
    expect(value.aluminumSaturation).toBeCloseTo(12.064, 3);
  });

  it("should preserve full precision without rounding", () => {
    const { value } = computeIndicators(acceptanceInput);
    const baseSum = 2.1 + 1.0 + 0.18;
    const effectiveCec = baseSum + 0.45;
    const potentialCec = baseSum + 6.2;

    expect(value.baseSum).toBe(baseSum);
    expect(value.effectiveCec).toBe(effectiveCec);
    expect(value.potentialCec).toBe(potentialCec);
    expect(value.baseSaturation).toBe((100 * baseSum) / potentialCec);
    expect(value.aluminumSaturation).toBe((100 * 0.45) / effectiveCec);
  });

  it("should keep effective and potential CEC as separate fields", () => {
    const { value } = computeIndicators(acceptanceInput);

    expect(value).toHaveProperty("effectiveCec");
    expect(value).toHaveProperty("potentialCec");
    expect(value.effectiveCec).not.toBe(value.potentialCec);
  });

  it("should emit formula steps in order with expected keys and sources", () => {
    const { steps } = computeIndicators(acceptanceInput);

    expect(steps.map((step) => step.key)).toEqual([
      "indicators.baseSum",
      "indicators.effectiveCec",
      "indicators.potentialCec",
      "indicators.baseSaturation",
      "indicators.aluminumSaturation",
    ]);
    expect(formulaSteps(steps)).toHaveLength(5);
    for (const step of formulaSteps(steps)) {
      expect(step.sourceIds).toEqual(SOURCES);
    }
  });

  it("should render the formula of each step", () => {
    const { steps } = computeIndicators(acceptanceInput);

    expect(formulaSteps(steps).map(renderFormula)).toEqual([
      "SB = Ca²⁺ + Mg²⁺ + K⁺",
      "t = SB + Al³⁺",
      "T = SB + (H + Al)",
      "V = 100 × SB / T",
      "m = 100 × Al³⁺ / t",
    ]);
  });

  it("should carry the actual numbers and units in step inputs and results", () => {
    const { steps, value } = computeIndicators(acceptanceInput);

    const baseSum = formulaStepByKey(steps, "indicators.baseSum");
    expect(baseSum.inputs).toEqual([
      { symbol: "Ca²⁺", value: 2.1, unit: "cmolc/dm3" },
      { symbol: "Mg²⁺", value: 1.0, unit: "cmolc/dm3" },
      { symbol: "K⁺", value: 0.18, unit: "cmolc/dm3" },
    ]);
    expect(baseSum.result).toEqual({ symbol: "SB", value: value.baseSum, unit: "cmolc/dm3" });

    const effectiveCec = formulaStepByKey(steps, "indicators.effectiveCec");
    expect(effectiveCec.inputs).toEqual([
      { symbol: "SB", value: value.baseSum, unit: "cmolc/dm3" },
      { symbol: "Al³⁺", value: 0.45, unit: "cmolc/dm3" },
    ]);
    expect(effectiveCec.result).toEqual({
      symbol: "t",
      value: value.effectiveCec,
      unit: "cmolc/dm3",
    });

    const potentialCec = formulaStepByKey(steps, "indicators.potentialCec");
    expect(potentialCec.inputs).toEqual([
      { symbol: "SB", value: value.baseSum, unit: "cmolc/dm3" },
      { symbol: "H + Al", value: 6.2, unit: "cmolc/dm3" },
    ]);
    expect(potentialCec.result).toEqual({
      symbol: "T",
      value: value.potentialCec,
      unit: "cmolc/dm3",
    });

    const baseSaturation = formulaStepByKey(steps, "indicators.baseSaturation");
    expect(baseSaturation.inputs).toEqual([
      { symbol: "SB", value: value.baseSum, unit: "cmolc/dm3" },
      { symbol: "T", value: value.potentialCec, unit: "cmolc/dm3" },
    ]);
    expect(baseSaturation.result).toEqual({
      symbol: "V",
      value: value.baseSaturation,
      unit: "percent",
    });

    const aluminumSaturation = formulaStepByKey(steps, "indicators.aluminumSaturation");
    expect(aluminumSaturation.inputs).toEqual([
      { symbol: "Al³⁺", value: 0.45, unit: "cmolc/dm3" },
      { symbol: "t", value: value.effectiveCec, unit: "cmolc/dm3" },
    ]);
    expect(aluminumSaturation.result).toEqual({
      symbol: "m",
      value: value.aluminumSaturation,
      unit: "percent",
    });
  });

  it("should return null base saturation and a note when T is zero", () => {
    const { value, steps } = computeIndicators({
      calcium: 0,
      magnesium: 0,
      potassium: 0,
      aluminum: 0.5,
      potentialAcidity: 0,
    });

    expect(value.potentialCec).toBe(0);
    expect(value.baseSaturation).toBeNull();
    expect(value.aluminumSaturation).toBe(100);
    expect(steps.map((step) => step.key)).toEqual([
      "indicators.baseSum",
      "indicators.effectiveCec",
      "indicators.potentialCec",
      "indicators.baseSaturationNotComputable",
      "indicators.aluminumSaturation",
    ]);
    expect(stepKind(steps, "indicators.baseSaturationNotComputable")).toBe("note");
  });

  it("should return null aluminum saturation and a note when t is zero", () => {
    const { value, steps } = computeIndicators({
      calcium: 0,
      magnesium: 0,
      potassium: 0,
      aluminum: 0,
      potentialAcidity: 4,
    });

    expect(value.effectiveCec).toBe(0);
    expect(value.aluminumSaturation).toBeNull();
    expect(value.baseSaturation).toBe(0);
    expect(steps.map((step) => step.key)).toEqual([
      "indicators.baseSum",
      "indicators.effectiveCec",
      "indicators.potentialCec",
      "indicators.baseSaturation",
      "indicators.aluminumSaturationNotComputable",
    ]);
    expect(stepKind(steps, "indicators.aluminumSaturationNotComputable")).toBe("note");
  });

  it("should return both saturations as null with two notes when all inputs are zero", () => {
    const { value, steps } = computeIndicators({
      calcium: 0,
      magnesium: 0,
      potassium: 0,
      aluminum: 0,
      potentialAcidity: 0,
    });

    expect(value).toEqual({
      baseSum: 0,
      effectiveCec: 0,
      potentialCec: 0,
      baseSaturation: null,
      aluminumSaturation: null,
    });
    expect(steps.filter((step) => step.kind === "note").map((step) => step.key)).toEqual([
      "indicators.baseSaturationNotComputable",
      "indicators.aluminumSaturationNotComputable",
    ]);
  });
});

function stepKind(steps: CalculationStep[], key: string): CalculationStep["kind"] | undefined {
  return steps.find((step) => step.key === key)?.kind;
}
