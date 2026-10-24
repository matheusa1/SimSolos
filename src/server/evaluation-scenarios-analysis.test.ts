import { describe, expect, it } from "vitest";
import { interpretAnalysis, type AnalysisResult } from "./analysis/interpret-analysis";

/**
 * Evaluation scenarios from docs/cenarios-teste/cenarios-avaliacao.md.
 * Expected values come from docs/cenarios-teste/expected_values.py, computed outside the application.
 */

const sampleInput = {
  clayBand: "gt35lte60",
  clayPercent: "42",
  sandPercent: "28",
  siltPercent: "30",
  phosphorus: "6,4",
  carbon: "21",
  phCaCl2: "4,8",
  aluminum: "0,45",
  potentialAcidity: "6,2",
  calcium: "2,10",
  magnesium: "1,0",
  calciumPlusMagnesium: "",
  potassium: "0,18",
  potassiumUnit: "cmolc/dm3",
  targetBaseSaturation: "70",
};

const sampleConfig = {
  lime: { productId: "dolomiticLime", prnt: "85", caoPercent: "30", mgoPercent: "18" },
  phosphorus: { productId: "tripleSuperphosphate", p2o5Percent: "46", efficiencyPercent: "30", targetMgDm3: "" },
  potassium: { productId: "potassiumChloride", k2oPercent: "60", efficiencyPercent: "70", targetCmolcDm3: "" },
};

function analyze(overrides: Record<string, string> = {}): AnalysisResult {
  const response = interpretAnalysis({ ...sampleInput, ...overrides }, sampleConfig);
  if (!response.ok) throw new Error(`Expected ok response, got ${JSON.stringify(response.fieldErrors)}`);
  return response.result;
}

function inputErrors(overrides: Record<string, string>) {
  const response = interpretAnalysis({ ...sampleInput, ...overrides }, sampleConfig);
  if (response.ok) throw new Error("Expected field errors");
  return response.fieldErrors.input;
}

const classOf = (result: AnalysisResult, attribute: string) =>
  result.classifications.find((classification) => classification.attribute === attribute);

describe("CEN-01 — derived indicators of the sample", () => {
  it("should compute SB, t, T, V% and m%", () => {
    const { indicators } = analyze();
    expect(indicators.baseSum).toBeCloseTo(3.28, 6);
    expect(indicators.effectiveCec).toBeCloseTo(3.73, 6);
    expect(indicators.potentialCec).toBeCloseTo(9.48, 6);
    expect(indicators.baseSaturation).toBeCloseTo(34.599156, 6);
    expect(indicators.aluminumSaturation).toBeCloseTo(12.064343, 6);
  });

  it("should classify each attribute with the adopted rule", () => {
    const result = analyze();
    const expected: Record<string, string> = {
      phCaCl2: "highAcidity",
      phosphorus: "medium",
      potassium: "medium",
      calcium: "medium",
      magnesium: "medium",
      carbon: "high",
      aluminum: "medium",
      potentialAcidity: "high",
      baseSaturation: "low",
      aluminumSaturation: "low",
    };
    for (const [attribute, classKey] of Object.entries(expected)) {
      expect(classOf(result, attribute)?.classKey, attribute).toBe(classKey);
    }
  });
});

describe("CEN-02 — potassium informed in mg/dm³", () => {
  it("should convert K to cmolc/dm³ before the base sum", () => {
    const result = analyze({ potassium: "70,3764", potassiumUnit: "mg/dm3" });
    expect(result.soil.potassium).toBeCloseTo(0.18, 6);
    expect(result.indicators.baseSum).toBeCloseTo(3.28, 6);
  });
});

describe("CEN-03 — magnesium derived from Ca and Ca + Mg", () => {
  it("should derive Mg from the two informed values", () => {
    const result = analyze({ magnesium: "", calciumPlusMagnesium: "3,10" });
    expect(result.soil.magnesium).toBeCloseTo(1.0, 6);
  });
});

describe("CEN-04 — values on class limits", () => {
  it("should place a value equal to the upper limit in the lower class (min; max]", () => {
    const result = analyze({ phCaCl2: "5,0" });
    expect(classOf(result, "phCaCl2")?.classKey).toBe("highAcidity");
  });

  it("should move to the next class just above the limit", () => {
    const result = analyze({ phCaCl2: "5,01" });
    expect(classOf(result, "phCaCl2")?.classKey).toBe("mediumAcidity");
  });
});

describe("CEN-05 — invalid inputs", () => {
  it("should reject negative values, text and a missing required field", () => {
    expect(inputErrors({ phosphorus: "-1" }).phosphorus).toBeDefined();
    expect(inputErrors({ carbon: "abc" }).carbon).toBeDefined();
    expect(inputErrors({ aluminum: "" }).aluminum).toBeDefined();
  });

  it("should reject a percentage above 100", () => {
    expect(inputErrors({ targetBaseSaturation: "120" }).targetBaseSaturation).toBeDefined();
  });

  it("should reject Ca + Mg inconsistent with Ca and Mg beyond the tolerance", () => {
    expect(inputErrors({ calciumPlusMagnesium: "3,5" }).calciumPlusMagnesium).toBeDefined();
  });

  it("should accept Ca + Mg within the tolerance", () => {
    expect(() => analyze({ calciumPlusMagnesium: "3,15" })).not.toThrow();
  });
});

describe("CEN-06 — attribute without a compatible rule", () => {
  it("should mark sand and silt as not classifiable instead of using a nearby rule", () => {
    const result = analyze();
    for (const attribute of ["sand", "silt"]) {
      const classification = classOf(result, attribute);
      expect(classification?.classifiable, attribute).toBe(false);
      expect(classification?.classKey, attribute).toBeNull();
    }
  });
});

describe("CEN-08 — scenario after liming", () => {
  it("should recompute the indicators after the dolomitic lime and the K raise", () => {
    const { scenarioIndicators, correction } = analyze();
    expect(correction.liming.result.doseTHa).toBeCloseTo(3.948235, 6);
    expect(scenarioIndicators.baseSum).toBeCloseTo(6.69425, 5);
    expect(scenarioIndicators.potentialCec).toBeCloseTo(9.6, 6);
    expect(scenarioIndicators.baseSaturation).toBeCloseTo(69.731773, 5);
    expect(scenarioIndicators.aluminumSaturation).toBeCloseTo(0, 6);
  });
});
