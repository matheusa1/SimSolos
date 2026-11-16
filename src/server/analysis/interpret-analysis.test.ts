import { describe, expect, it } from "vitest";
import { computePhosphorusRaise, computePotassiumRaise } from "@/agronomy/nutrient-raise";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/server/schemas/messages";
import { interpretAnalysis, type AnalysisResult } from "./interpret-analysis";

const mockInput = {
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

const mockConfig = {
  lime: { productId: "dolomiticLime", prnt: "85", caoPercent: "30", mgoPercent: "18" },
  phosphorus: { productId: "tripleSuperphosphate", p2o5Percent: "46", efficiencyPercent: "30", targetMgDm3: "" },
  potassium: { productId: "potassiumChloride", k2oPercent: "60", efficiencyPercent: "70", targetCmolcDm3: "" },
};

function resultOf(input: unknown = mockInput, config: unknown = mockConfig): AnalysisResult {
  const response = interpretAnalysis(input, config);
  if (!response.ok) throw new Error(`Expected ok response, got ${JSON.stringify(response.fieldErrors)}`);
  return response.result;
}

function errorsOf(input: unknown, config: unknown = mockConfig) {
  const response = interpretAnalysis(input, config);
  if (response.ok) throw new Error("Expected field errors");
  return response.fieldErrors;
}

const stepsOf = (result: AnalysisResult, key: string) =>
  result.trace.find((group) => group.key === key)?.steps ?? [];

describe("interpretAnalysis — validation", () => {
  it("should accept numbers typed with a decimal comma", () => {
    const result = resultOf();
    expect(result.soil.calcium).toBe(2.1);
    expect(result.soil.phosphorus).toBe(6.4);
  });

  it("should report config errors by dot path", () => {
    const config = { ...mockConfig, lime: { ...mockConfig.lime, prnt: "0" } };
    const errors = errorsOf(mockInput, config);
    expect(errors.config["lime.prnt"]).toBeDefined();
    expect(errors.input).toEqual({});
  });

  it("should report input and config errors together", () => {
    const config = { ...mockConfig, lime: { ...mockConfig.lime, prnt: "0" } };
    const errors = errorsOf({ ...mockInput, phosphorus: "abc" }, config);
    expect(errors.input.phosphorus).toBeDefined();
    expect(errors.config["lime.prnt"]).toBeDefined();
  });

  it("should reject an informed Ca + Mg inconsistent with Ca and Mg", () => {
    const errors = errorsOf({ ...mockInput, calciumPlusMagnesium: "3,5" });
    const expected = fillTemplate(ptBR.validation.calciumMagnesiumInconsistent, {
      informed: 3.5,
      computed: 3.1,
      tolerance: 0.1,
    });
    expect(errors.input.calciumPlusMagnesium).toEqual([expected]);
    expect(expected).toContain("3,5");
  });

  it("should report Ca/Mg inconsistency together with config errors", () => {
    const config = { ...mockConfig, lime: { ...mockConfig.lime, prnt: "0" } };
    const errors = errorsOf({ ...mockInput, calciumPlusMagnesium: "3,5" }, config);
    expect(errors.input.calciumPlusMagnesium).toHaveLength(1);
    expect(errors.config["lime.prnt"]).toBeDefined();
  });
});

describe("interpretAnalysis — conversions", () => {
  it("should convert potassium given in mg/dm³ and trace it", () => {
    const result = resultOf({ ...mockInput, potassium: "70,3764", potassiumUnit: "mg/dm3" });
    expect(result.soil.potassium).toBeCloseTo(0.18, 4);
    expect(stepsOf(result, "conversions").map((step) => step.key)).toContain("conversions.potassium");
  });

  it("should derive calcium from the Ca + Mg sum and trace it", () => {
    const result = resultOf({ ...mockInput, calcium: "", calciumPlusMagnesium: "3,1" });
    expect(result.soil.calcium).toBeCloseTo(2.1, 10);
    expect(result.soil.calciumPlusMagnesium).toBe(3.1);
    expect(stepsOf(result, "conversions").map((step) => step.key)).toContain("conversions.calciumFromSum");
  });
});

describe("interpretAnalysis — interpretation", () => {
  it("should compute the soil indicators", () => {
    const { indicators } = resultOf();
    expect(indicators.baseSum).toBeCloseTo(3.28, 10);
    expect(indicators.effectiveCec).toBeCloseTo(3.73, 10);
    expect(indicators.potentialCec).toBeCloseTo(9.48, 10);
    expect(indicators.baseSaturation).toBeCloseTo(34.6, 1);
    expect(indicators.aluminumSaturation).toBeCloseTo(12.06, 2);
  });

  it("should keep the informed texture in the soil summary", () => {
    const { soil } = resultOf();
    expect(soil).toMatchObject({ clayBand: "gt35lte60", clayPercent: 42, sandPercent: 28, siltPercent: 30 });
  });

  it("should omit sand and silt when they were not informed", () => {
    const { soil } = resultOf({ ...mockInput, sandPercent: "", siltPercent: "" });
    expect(soil.clayPercent).toBe(42);
    expect(Object.keys(soil)).not.toContain("sandPercent");
    expect(Object.keys(soil)).not.toContain("siltPercent");
  });

  it("should classify every informed attribute, leaving sand and silt not classifiable", () => {
    const { classifications } = resultOf();
    const byAttribute = new Map(classifications.map((item) => [item.attribute, item]));
    expect([...byAttribute.keys()]).toEqual([
      "phCaCl2",
      "phosphorus",
      "potassium",
      "calcium",
      "magnesium",
      "carbon",
      "aluminum",
      "potentialAcidity",
      "baseSaturation",
      "aluminumSaturation",
      "clay",
      "sand",
      "silt",
    ]);
    expect(byAttribute.get("phosphorus")?.classifiable).toBe(true);
    expect(byAttribute.get("sand")?.classifiable).toBe(false);
    expect(byAttribute.get("silt")?.classifiable).toBe(false);
  });

  it("should skip sand and silt classifications when they were not informed", () => {
    const { classifications } = resultOf({ ...mockInput, sandPercent: "", siltPercent: "" });
    const attributes = classifications.map((item) => item.attribute);
    expect(attributes).toContain("clay");
    expect(attributes).not.toContain("sand");
    expect(attributes).not.toContain("silt");
  });

  it("should list base saturation below target first among out-of-target items", () => {
    const { outOfTarget } = resultOf();
    expect(outOfTarget[0]).toMatchObject({ attribute: "baseSaturation", reason: "belowTarget", target: 70 });
  });
});

describe("interpretAnalysis — correction", () => {
  it("should record in the trace where default P and K targets came from", () => {
    const result = resultOf();
    expect(stepsOf(result, "phosphorus")[0]).toEqual({
      kind: "note",
      key: "targets.phosphorusDefault",
      params: { clayBand: "gt35lte60", target: 10 },
    });
    expect(stepsOf(result, "potassium")[0]).toEqual({
      kind: "note",
      key: "targets.potassiumDefault",
      params: { clayBand: "gt35lte60", target: 0.3 },
    });
  });

  it("should not add default target notes when targets are informed", () => {
    const config = {
      ...mockConfig,
      phosphorus: { ...mockConfig.phosphorus, targetMgDm3: "12" },
      potassium: { ...mockConfig.potassium, targetCmolcDm3: "0,25" },
    };
    const result = resultOf(mockInput, config);
    expect(stepsOf(result, "phosphorus")[0]).toMatchObject({ key: "phosphorus.deficit" });
    expect(stepsOf(result, "potassium")[0]).toMatchObject({ key: "potassium.deficit" });
  });

  it("should apply the clay band default targets when none are informed", () => {
    const { targets } = resultOf();
    expect(targets).toEqual({
      baseSaturation: 70,
      phosphorusMgDm3: 10,
      potassiumCmolcDm3: 0.3,
      phosphorusDefaultApplied: true,
      potassiumDefaultApplied: true,
    });
  });

  it("should use informed P and K targets", () => {
    const config = {
      ...mockConfig,
      phosphorus: { ...mockConfig.phosphorus, targetMgDm3: "12" },
      potassium: { ...mockConfig.potassium, targetCmolcDm3: "0,4" },
    };
    const { targets } = resultOf(mockInput, config);
    expect(targets).toMatchObject({
      phosphorusMgDm3: 12,
      potassiumCmolcDm3: 0.4,
      phosphorusDefaultApplied: false,
      potassiumDefaultApplied: false,
    });
  });

  it("should compute the liming dose with the selected product", () => {
    const { liming } = resultOf().correction;
    expect(liming.productId).toBe("dolomiticLime");
    expect(liming.params).toEqual({ prnt: 85, caoPercent: 30, mgoPercent: 18 });
    expect(liming.result.needed).toBe(true);
    expect(liming.result.doseTHa).toBeCloseTo(3.95, 2);
  });

  it("should delegate the phosphorus and potassium raise to the agronomy module", () => {
    const { phosphorus, potassium } = resultOf().correction;
    const source = (concentrationPercent: number, efficiencyPercent: number) => ({
      concentrationPercent,
      efficiencyPercent,
    });
    expect(phosphorus.productId).toBe("tripleSuperphosphate");
    expect(phosphorus.params).toEqual({ p2o5Percent: 46, efficiencyPercent: 30 });
    expect(phosphorus.result).toEqual(
      computePhosphorusRaise({ current: 6.4, target: 10, depthCm: 20, source: source(46, 30) }).value,
    );
    expect(potassium.productId).toBe("potassiumChloride");
    expect(potassium.params).toEqual({ k2oPercent: 60, efficiencyPercent: 70 });
    expect(potassium.result).toEqual(
      computePotassiumRaise({ current: 0.18, target: 0.3, depthCm: 20, source: source(60, 70) }).value,
    );
  });

  it("should skip liming with a note when base saturation cannot be computed", () => {
    const zeroCec = {
      ...mockInput,
      aluminum: "0",
      potentialAcidity: "0",
      calcium: "0",
      magnesium: "0",
      potassium: "0",
    };
    const result = resultOf(zeroCec);
    expect(result.correction.liming.result).toEqual({
      needed: false,
      doseTHa: 0,
      calciumSupply: 0,
      magnesiumSupply: 0,
    });
    expect(stepsOf(result, "liming").map((step) => step.key)).toEqual(["liming.notComputable"]);
    const attributes = result.comparison.map((row) => row.attribute);
    expect(attributes).not.toContain("baseSaturation");
    expect(attributes).not.toContain("aluminumSaturation");
  });
});

describe("interpretAnalysis — scenario and comparison", () => {
  it("should estimate indicators after liming and nutrient raise", () => {
    const result = resultOf();
    expect(result.scenarioIndicators.baseSaturation).toBeGreaterThan(result.indicators.baseSaturation ?? 0);
  });

  it("should build comparison rows in the documented order", () => {
    const { comparison } = resultOf();
    expect(comparison.map((row) => row.attribute)).toEqual([
      "baseSaturation",
      "aluminumSaturation",
      "phCaCl2",
      "calcium",
      "magnesium",
      "potassium",
      "phosphorus",
      "aluminum",
      "potentialAcidity",
      "baseSum",
      "effectiveCec",
      "potentialCec",
    ]);
  });

  it("should leave pH not estimated after correction", () => {
    const ph = resultOf().comparison.find((row) => row.attribute === "phCaCl2");
    expect(ph).toMatchObject({ before: 4.8, after: null, afterClass: null, estimated: false, unit: "pH" });
    expect(ph?.beforeClass?.classKey).not.toBeNull();
  });

  it("should show V raised and Al not increased after correction", () => {
    const rows = new Map(resultOf().comparison.map((row) => [row.attribute, row]));
    const v = rows.get("baseSaturation");
    const al = rows.get("aluminum");
    expect(v?.estimated).toBe(true);
    expect(v?.after ?? 0).toBeGreaterThan(v?.before ?? 0);
    expect(v?.afterClass).not.toBeNull();
    expect(al?.after ?? Infinity).toBeLessThanOrEqual(al?.before ?? 0);
  });

  it("should carry the estimated P and K after the raise", () => {
    const result = resultOf();
    const rows = new Map(result.comparison.map((row) => [row.attribute, row]));
    expect(rows.get("phosphorus")?.after).toBe(result.correction.phosphorus.result.estimatedAfter);
    expect(rows.get("potassium")?.after).toBe(result.correction.potassium.result.estimatedAfter);
  });

  it("should leave unclassified sums without classes", () => {
    const sb = resultOf().comparison.find((row) => row.attribute === "baseSum");
    expect(sb).toMatchObject({ unit: "cmolc/dm3", beforeClass: null, afterClass: null, estimated: true });
    expect(sb?.before).toBeCloseTo(3.28, 10);
  });
});

describe("interpretAnalysis — trace and serialization", () => {
  it("should group the trace in the documented order without empty groups", () => {
    const { trace } = resultOf();
    expect(trace.map((group) => group.key)).toEqual([
      "conversions",
      "indicators",
      "classification",
      "outOfTarget",
      "liming",
      "phosphorus",
      "potassium",
      "limingScenario",
    ]);
    for (const group of trace) expect(group.steps.length).toBeGreaterThan(0);
  });

  it("should record the Ca + Mg sum as a conversion step", () => {
    const keys = stepsOf(resultOf(), "conversions").map((step) => step.key);
    expect(keys).toEqual(["conversions.calciumMagnesiumSum"]);
  });

  it("should trace the scenario, then the after indicators, then the after classifications", () => {
    const keys = stepsOf(resultOf(), "limingScenario").map((step) => step.key);
    const firstIndex = (prefix: string) => keys.findIndex((key) => key.startsWith(prefix));
    expect(firstIndex("limingScenario.")).toBe(0);
    expect(firstIndex("indicators.")).toBeGreaterThan(firstIndex("limingScenario."));
    expect(firstIndex("classification.")).toBeGreaterThan(firstIndex("indicators."));
  });

  it("should return a plain JSON-serializable result", () => {
    const result = resultOf();
    expect(JSON.parse(JSON.stringify(result))).toStrictEqual(result);
  });
});
