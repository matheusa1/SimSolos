import { describe, expect, it } from "vitest";

import { CAO_KG_PER_CMOLC_PER_CM, MGO_KG_PER_CMOLC_PER_CM } from "./constants";
import { computeIndicators, type IndicatorInput } from "./indicators";
import {
  computeLiming,
  estimateLimingScenario,
  type LimeParameters,
  type LimingInput,
} from "./liming";
import { renderFormula } from "./trace";
import type { CalculationStep, FormulaStep } from "./types";

function formulaSteps(steps: CalculationStep[]): FormulaStep[] {
  return steps.filter((step): step is FormulaStep => step.kind === "formula");
}

const DOLOMITIC: LimeParameters = { prnt: 85, caoPercent: 30, mgoPercent: 18 };
const POTENTIAL_CEC = 9.48;
const BASE_SATURATION = (100 * 3.28) / 9.48;

function limingInput(overrides: Partial<LimingInput> = {}): LimingInput {
  return {
    baseSaturation: BASE_SATURATION,
    targetBaseSaturation: 70,
    potentialCec: POTENTIAL_CEC,
    depthCm: 20,
    product: DOLOMITIC,
    ...overrides,
  };
}

describe("computeLiming", () => {
  it.each([
    [85, 3.948, 3],
    [90, 3.729, 3],
    [78, 4.3026, 4],
  ])("should compute the lime requirement for PRNT %d", (prnt, expected, digits) => {
    const { value } = computeLiming(limingInput({ product: { ...DOLOMITIC, prnt } }));

    expect(value.needed).toBe(true);
    expect(value.doseTHa).toBeCloseTo(expected, digits);
  });

  it("should match the acceptance dose of about 3.95 t/ha for PRNT 85", () => {
    const { value } = computeLiming(limingInput());

    expect(value.doseTHa).toBeCloseTo(3.95, 2);
    expect(value.doseTHa).toBe((((70 - BASE_SATURATION) * POTENTIAL_CEC) / 85) * 1);
  });

  it("should double the dose for a 40 cm layer", () => {
    const shallow = computeLiming(limingInput()).value.doseTHa;
    const deep = computeLiming(limingInput({ depthCm: 40 })).value.doseTHa;

    expect(deep).toBeCloseTo(2 * shallow, 12);
  });

  it.each([
    ["equal to", 70],
    ["above", 75.5],
  ])("should report no need when V1 is %s V2", (_label, baseSaturation) => {
    const { value, steps } = computeLiming(limingInput({ baseSaturation }));

    expect(value).toEqual({ needed: false, doseTHa: 0, calciumSupply: 0, magnesiumSupply: 0 });
    expect(steps.map((step) => step.key)).toEqual(["conversions.layerFactor", "liming.noNeed"]);
    expect(steps[1]).toEqual({
      kind: "note",
      key: "liming.noNeed",
      params: { V1: baseSaturation, V2: 70 },
    });
  });

  it("should compute calcium and magnesium supply for a dolomitic lime exactly by formula", () => {
    const { value } = computeLiming(limingInput());
    const dose = value.doseTHa;

    expect(value.calciumSupply).toBe(
      (((((dose * 1000 * 30) / 100) * 85) / 100) / (CAO_KG_PER_CMOLC_PER_CM * 20)),
    );
    expect(value.magnesiumSupply).toBe(
      (((((dose * 1000 * 18) / 100) * 85) / 100) / (MGO_KG_PER_CMOLC_PER_CM * 20)),
    );
  });

  it("should give different doses and supplies for products with different PRNT, CaO and MgO", () => {
    const dolomitic = computeLiming(limingInput()).value;
    const calcitic = computeLiming(
      limingInput({ product: { prnt: 95, caoPercent: 48, mgoPercent: 3 } }),
    ).value;

    expect(calcitic.doseTHa).not.toBe(dolomitic.doseTHa);
    expect(calcitic.calciumSupply).not.toBe(dolomitic.calciumSupply);
    expect(calcitic.magnesiumSupply).not.toBe(dolomitic.magnesiumSupply);
    expect(calcitic.calciumSupply).toBeGreaterThan(dolomitic.calciumSupply);
    expect(calcitic.magnesiumSupply).toBeLessThan(dolomitic.magnesiumSupply);
  });

  it("should emit layer factor, requirement and supply steps with sources and assumption", () => {
    const { steps } = computeLiming(limingInput());

    expect(steps.map((step) => step.key)).toEqual([
      "conversions.layerFactor",
      "liming.requirement",
      "liming.calciumSupply",
      "liming.magnesiumSupply",
    ]);
    const limingSteps = formulaSteps(steps).slice(1);
    for (const step of limingSteps) {
      expect(step.sourceIds).toEqual(["pauletti-motta-2019"]);
    }
    expect(limingSteps[0]?.assumptionKey).toBeUndefined();
    expect(limingSteps[1]?.assumptionKey).toBe("limingReactiveFraction");
    expect(limingSteps[2]?.assumptionKey).toBe("limingReactiveFraction");
  });

  it("should render the liming formulas", () => {
    const { steps } = computeLiming(limingInput());

    expect(formulaSteps(steps).slice(1).map(renderFormula)).toEqual([
      "NC = (V₂ − V₁) × T / PRNT × f_p",
      "ΔCa²⁺ = NC × 1000 × CaO / 100 × PRNT / 100 / (c_Ca × p)",
      "ΔMg²⁺ = NC × 1000 × MgO / 100 × PRNT / 100 / (c_Mg × p)",
    ]);
  });

  it("should carry inputs and results with units in the requirement and supply steps", () => {
    const { steps, value } = computeLiming(limingInput());
    const [, requirement, calcium, magnesium] = formulaSteps(steps);

    expect(requirement?.inputs).toEqual([
      { symbol: "V₂", value: 70, unit: "percent" },
      { symbol: "V₁", value: BASE_SATURATION, unit: "percent" },
      { symbol: "T", value: POTENTIAL_CEC, unit: "cmolc/dm3" },
      { symbol: "PRNT", value: 85, unit: "percent" },
      { symbol: "f_p", value: 1, unit: "none" },
    ]);
    expect(requirement?.result).toEqual({ symbol: "NC", value: value.doseTHa, unit: "t/ha" });

    expect(calcium?.inputs).toEqual([
      { symbol: "NC", value: value.doseTHa, unit: "t/ha" },
      { symbol: "CaO", value: 30, unit: "percent" },
      { symbol: "PRNT", value: 85, unit: "percent" },
      { symbol: "c_Ca", value: CAO_KG_PER_CMOLC_PER_CM, unit: "none" },
      { symbol: "p", value: 20, unit: "cm" },
    ]);
    expect(calcium?.result).toEqual({
      symbol: "ΔCa²⁺",
      value: value.calciumSupply,
      unit: "cmolc/dm3",
    });

    expect(magnesium?.inputs).toEqual([
      { symbol: "NC", value: value.doseTHa, unit: "t/ha" },
      { symbol: "MgO", value: 18, unit: "percent" },
      { symbol: "PRNT", value: 85, unit: "percent" },
      { symbol: "c_Mg", value: MGO_KG_PER_CMOLC_PER_CM, unit: "none" },
      { symbol: "p", value: 20, unit: "cm" },
    ]);
    expect(magnesium?.result).toEqual({
      symbol: "ΔMg²⁺",
      value: value.magnesiumSupply,
      unit: "cmolc/dm3",
    });
  });
});

describe("estimateLimingScenario", () => {
  const soil: IndicatorInput = {
    calcium: 2.1,
    magnesium: 1.0,
    potassium: 0.18,
    aluminum: 0.45,
    potentialAcidity: 6.2,
  };
  const supply = { calciumSupply: 1.5, magnesiumSupply: 0.8 };

  it("should add the supplies to calcium and magnesium and keep potassium", () => {
    const { value } = estimateLimingScenario(soil, supply);

    expect(value.calcium).toBe(2.1 + 1.5);
    expect(value.magnesium).toBe(1.0 + 0.8);
    expect(value.potassium).toBe(0.18);
  });

  it("should subtract the neutralized charge from H + Al without flooring", () => {
    const { value } = estimateLimingScenario(soil, supply);

    expect(value.potentialAcidity).toBe(6.2 - (1.5 + 0.8));
  });

  it("should floor aluminum at zero", () => {
    const { value } = estimateLimingScenario(soil, supply);

    expect(value.aluminum).toBe(0);
  });

  it("should reduce aluminum without flooring when the neutralized charge is smaller", () => {
    const { value } = estimateLimingScenario(soil, { calciumSupply: 0.1, magnesiumSupply: 0.05 });

    expect(value.aluminum).toBe(0.45 - (0.1 + 0.05));
  });

  it("should floor H + Al at zero", () => {
    const { value } = estimateLimingScenario(soil, { calciumSupply: 5, magnesiumSupply: 3 });

    expect(value.potentialAcidity).toBe(0);
  });

  it("should keep T unchanged when H + Al is not floored", () => {
    const before = computeIndicators(soil).value.potentialCec;
    const after = computeIndicators(estimateLimingScenario(soil, supply).value).value.potentialCec;

    expect(after).toBeCloseTo(before, 12);
  });

  it("should emit scenario steps in order with sources and assumption", () => {
    const { steps } = estimateLimingScenario(soil, supply);

    expect(steps.map((step) => step.key)).toEqual([
      "limingScenario.neutralized",
      "limingScenario.calcium",
      "limingScenario.magnesium",
      "limingScenario.aluminum",
      "limingScenario.potentialAcidity",
    ]);
    for (const step of formulaSteps(steps)) {
      expect(step.sourceIds).toEqual(["pauletti-motta-2019"]);
      expect(step.assumptionKey).toBe("limingReactiveFraction");
    }
  });

  it("should render the scenario formulas with primed results", () => {
    const { steps } = estimateLimingScenario(soil, supply);

    expect(formulaSteps(steps).map(renderFormula)).toEqual([
      "N = ΔCa²⁺ + ΔMg²⁺",
      "Ca²⁺' = Ca²⁺ + ΔCa²⁺",
      "Mg²⁺' = Mg²⁺ + ΔMg²⁺",
      "Al³⁺' = max(0, Al³⁺ − N)",
      "H + Al' = max(0, (H + Al) − N)",
    ]);
  });

  it("should carry values and units in the scenario steps", () => {
    const { steps, value } = estimateLimingScenario(soil, supply);
    const [neutralized, , , aluminum] = formulaSteps(steps);

    expect(neutralized?.inputs).toEqual([
      { symbol: "ΔCa²⁺", value: 1.5, unit: "cmolc/dm3" },
      { symbol: "ΔMg²⁺", value: 0.8, unit: "cmolc/dm3" },
    ]);
    expect(neutralized?.result).toEqual({ symbol: "N", value: 1.5 + 0.8, unit: "cmolc/dm3" });
    expect(aluminum?.result).toEqual({
      symbol: "Al³⁺'",
      value: value.aluminum,
      unit: "cmolc/dm3",
    });
  });
});
