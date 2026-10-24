import { describe, expect, it } from "vitest";

import { interpretationRules, type InterpretationRule } from "@/reference-data";

import {
  clayBandOf,
  classifyAll,
  classifyAttribute,
  findOutOfTarget,
  type ClassificationRequest,
} from "./classification";
import type { ClassificationStep } from "./types";

function classify(request: ClassificationRequest) {
  return classifyAttribute(request, interpretationRules).value;
}

describe("clayBandOf", () => {
  it.each([
    [0, "lte15"],
    [15, "lte15"],
    [15.0001, "gt15lte35"],
    [35, "gt15lte35"],
    [35.0001, "gt35lte60"],
    [60, "gt35lte60"],
    [60.0001, "gt60"],
    [90, "gt60"],
  ] as const)("should map %s%% clay to band %s", (clay, band) => {
    expect(clayBandOf(clay)).toBe(band);
  });
});

describe("classifyAttribute with real interpretation rules", () => {
  it.each([
    ["phCaCl2", 4.0, "veryHighAcidity"],
    ["phCaCl2", 4.3, "veryHighAcidity"],
    ["phCaCl2", 4.3000001, "highAcidity"],
    ["phCaCl2", 5.0, "highAcidity"],
    ["phCaCl2", 5.3, "mediumAcidity"],
    ["phCaCl2", 5.8, "lowAcidity"],
    ["phCaCl2", 6.5, "veryLowAcidity"],
    ["potassium", 0.05, "veryLow"],
    ["potassium", 0.1, "low"],
    ["potassium", 0.21, "medium"],
    ["potassium", 0.22, "high"],
    ["potassium", 0.6, "veryHigh"],
    ["calcium", 1.5, "low"],
    ["calcium", 3, "medium"],
    ["calcium", 5, "high"],
    ["magnesium", 0.4, "low"],
    ["magnesium", 0.8, "medium"],
    ["magnesium", 1.2, "high"],
    ["carbon", 6, "low"],
    ["carbon", 10, "medium"],
    ["carbon", 20, "high"],
    ["aluminum", 0.1, "low"],
    ["aluminum", 0.3, "medium"],
    ["aluminum", 0.8, "high"],
    ["potentialAcidity", 2, "low"],
    ["potentialAcidity", 4, "medium"],
    ["potentialAcidity", 6.2, "high"],
    ["baseSaturation", 20, "veryLow"],
    ["baseSaturation", 40, "low"],
    ["baseSaturation", 70, "medium"],
    ["baseSaturation", 80, "high"],
    ["baseSaturation", 95, "veryHigh"],
    ["aluminumSaturation", 10, "low"],
    ["aluminumSaturation", 20, "medium"],
    ["aluminumSaturation", 40, "high"],
    ["aluminumSaturation", 60, "veryHigh"],
    ["clay", 40, "gt35lte60"],
  ] as const)("should classify %s %s as %s", (attribute, value, classKey) => {
    const result = classify({ attribute, value });
    expect(result.classifiable).toBe(true);
    expect(result.reason).toBeNull();
    expect(result.classKey).toBe(classKey);
  });

  it.each([
    [2, "veryLow"],
    [4, "low"],
    [8, "medium"],
    [8.01, "high"],
    [15, "veryHigh"],
  ] as const)("should classify phosphorus %s in clay band gt35lte60 as %s", (value, classKey) => {
    expect(classify({ attribute: "phosphorus", value, clayBand: "gt35lte60" }).classKey).toBe(classKey);
  });

  it("should classify the same phosphorus value differently per clay band", () => {
    expect(classify({ attribute: "phosphorus", value: 5, clayBand: "lte15" }).classKey).toBe("veryLow");
    expect(classify({ attribute: "phosphorus", value: 5, clayBand: "gt60" }).classKey).toBe("high");
  });

  it("should expose rule metadata and status of the matched class", () => {
    expect(classify({ attribute: "phosphorus", value: 8, clayBand: "gt35lte60" })).toEqual({
      attribute: "phosphorus",
      value: 8,
      unit: "mg/dm3",
      classifiable: true,
      reason: null,
      ruleId: "phosphorus-mehlich1-gt35lte60",
      classKey: "medium",
      status: "adequate",
      interval: { min: 5, max: 8 },
      sourceIds: ["sousa-lobato-2004"],
    });
  });

  it("should flag attention classes through status", () => {
    expect(classify({ attribute: "phCaCl2", value: 4.0 }).status).toBe("attention");
    expect(classify({ attribute: "aluminum", value: 0.1 }).status).toBe("adequate");
  });

  it("should filter by method when provided", () => {
    expect(classify({ attribute: "potassium", value: 0.3, method: "mehlich1" }).classKey).toBe("high");
    const other = classify({ attribute: "potassium", value: 0.3, method: "resin" });
    expect(other.classifiable).toBe(false);
    expect(other.reason).toBe("noRule");
  });

  it("should not classify phosphorus without a clay band", () => {
    const result = classify({ attribute: "phosphorus", value: 8 });
    expect(result).toMatchObject({
      classifiable: false,
      reason: "missingCondition",
      unit: null,
      ruleId: null,
      classKey: null,
      status: null,
      interval: null,
    });
  });

  it("should not classify phosphorus when clay band is null", () => {
    expect(classify({ attribute: "phosphorus", value: 8, clayBand: null }).reason).toBe("missingCondition");
  });

  it("should not classify attributes without a rule such as sand and silt", () => {
    expect(classify({ attribute: "sand", value: 30 })).toEqual({
      attribute: "sand",
      value: 30,
      unit: null,
      classifiable: false,
      reason: "noRule",
      ruleId: null,
      classKey: null,
      status: null,
      interval: null,
      sourceIds: [],
    });
    expect(classify({ attribute: "silt", value: 30 }).reason).toBe("noRule");
  });
});

function fixtureRule(overrides: Partial<InterpretationRule> & Pick<InterpretationRule, "id">): InterpretationRule {
  return {
    attribute: "phosphorus",
    unit: "mg/dm3",
    method: "mehlich1",
    conditions: {},
    classes: [
      { classKey: "low", interval: { min: null, max: 10 }, status: "attention" },
      { classKey: "high", interval: { min: 10, max: null }, status: "adequate" },
    ],
    sourceIds: ["raij-1997"],
    needsReview: false,
    ...overrides,
  };
}

describe("classifyAttribute with fixture rules", () => {
  it("should report missingCondition when every candidate requires a clay band", () => {
    const rules = [
      fixtureRule({ id: "p-a", conditions: { clayBand: "lte15" } }),
      fixtureRule({ id: "p-b", conditions: { clayBand: "gt60" } }),
    ];
    expect(classifyAttribute({ attribute: "phosphorus", value: 5 }, rules).value.reason).toBe("missingCondition");
  });

  it("should never fall back to another clay band", () => {
    const rules = [fixtureRule({ id: "p-a", conditions: { clayBand: "lte15" } })];
    const result = classifyAttribute({ attribute: "phosphorus", value: 5, clayBand: "gt60" }, rules).value;
    expect(result.classifiable).toBe(false);
    expect(result.classKey).toBeNull();
  });

  it("should report noRule when no rule exists for the attribute", () => {
    const rules = [fixtureRule({ id: "p-a" })];
    expect(classifyAttribute({ attribute: "sand", value: 40 }, rules).value.reason).toBe("noRule");
  });

  it("should throw when more than one rule matches", () => {
    const rules = [fixtureRule({ id: "p-a" }), fixtureRule({ id: "p-b" })];
    expect(() => classifyAttribute({ attribute: "phosphorus", value: 5 }, rules)).toThrow(/p-a.*p-b/);
  });

  it("should report noMatchingInterval when the value falls in a gap", () => {
    const rules = [
      fixtureRule({
        id: "p-gap",
        classes: [
          { classKey: "low", interval: { min: null, max: 10 }, status: "attention" },
          { classKey: "high", interval: { min: 20, max: null }, status: "adequate" },
        ],
      }),
    ];
    const result = classifyAttribute({ attribute: "phosphorus", value: 15 }, rules);
    expect(result.value).toMatchObject({ classifiable: false, reason: "noMatchingInterval", unit: null });
    expect(result.steps).toEqual([
      expect.objectContaining({ ruleId: null, interval: null, classKey: null, unit: "mg/dm3" }),
    ]);
  });
});

describe("classification trace", () => {
  it("should emit one classification step for a classified value", () => {
    const { steps } = classifyAttribute(
      { attribute: "phosphorus", value: 8, clayBand: "gt35lte60", method: "mehlich1" },
      interpretationRules,
    );
    expect(steps).toEqual<ClassificationStep[]>([
      {
        kind: "classification",
        key: "classification.phosphorus",
        attribute: "phosphorus",
        value: 8,
        unit: "mg/dm3",
        ruleId: "phosphorus-mehlich1-gt35lte60",
        interval: { min: 5, max: 8 },
        classKey: "medium",
        status: "adequate",
        conditions: { method: "mehlich1", clayBand: "gt35lte60" },
        sourceIds: ["sousa-lobato-2004"],
      },
    ]);
  });

  it("should omit absent conditions from the step", () => {
    const { steps } = classifyAttribute({ attribute: "potassium", value: 0.3 }, interpretationRules);
    expect(steps).toHaveLength(1);
    expect(steps[0]).toMatchObject({ conditions: {}, ruleId: "potassium", unit: "cmolc/dm3" });
  });

  it("should emit a step with unit none when there is no rule", () => {
    const { steps } = classifyAttribute({ attribute: "sand", value: 30 }, interpretationRules);
    expect(steps).toEqual<ClassificationStep[]>([
      {
        kind: "classification",
        key: "classification.sand",
        attribute: "sand",
        value: 30,
        unit: "none",
        ruleId: null,
        interval: null,
        classKey: null,
        status: null,
        conditions: {},
        sourceIds: [],
      },
    ]);
  });

  it("should emit a step with the candidate unit when the condition is missing", () => {
    const { steps } = classifyAttribute({ attribute: "phosphorus", value: 8 }, interpretationRules);
    expect(steps).toEqual([
      expect.objectContaining({ unit: "mg/dm3", ruleId: null, classKey: null, interval: null }),
    ]);
  });
});

describe("classifyAll", () => {
  it("should classify each request in order and concatenate the steps", () => {
    const result = classifyAll(
      [
        { attribute: "phCaCl2", value: 4.0 },
        { attribute: "sand", value: 30 },
        { attribute: "baseSaturation", value: 70 },
      ],
      interpretationRules,
    );
    expect(result.value.map((entry) => entry.classKey)).toEqual(["veryHighAcidity", null, "medium"]);
    expect(result.steps.map((step) => step.key)).toEqual([
      "classification.phCaCl2",
      "classification.sand",
      "classification.baseSaturation",
    ]);
  });

  it("should return empty results for no requests", () => {
    expect(classifyAll([], interpretationRules)).toEqual({ value: [], steps: [] });
  });
});

describe("findOutOfTarget", () => {
  const classifications = classifyAll(
    [
      { attribute: "phCaCl2", value: 4.6 },
      { attribute: "potassium", value: 0.3 },
      { attribute: "sand", value: 30 },
      { attribute: "aluminum", value: 0.45 },
      { attribute: "phosphorus", value: 4 },
    ],
    interpretationRules,
  ).value;

  it("should list classifiable attention classes in order, skipping adequate and unclassifiable ones", () => {
    const result = findOutOfTarget(classifications, { value: 70, target: 70 });
    expect(result.value).toEqual([
      { attribute: "phCaCl2", reason: "attentionClass", value: 4.6, classKey: "highAcidity", unit: "pH" },
      { attribute: "aluminum", reason: "attentionClass", value: 0.45, classKey: "medium", unit: "cmolc/dm3" },
    ]);
    expect(result.steps).toEqual([
      { kind: "note", key: "outOfTarget.attentionClass", params: { attribute: "phCaCl2", classKey: "highAcidity", value: 4.6 } },
      { kind: "note", key: "outOfTarget.attentionClass", params: { attribute: "aluminum", classKey: "medium", value: 0.45 } },
    ]);
  });

  it("should put base saturation below target first", () => {
    const result = findOutOfTarget(classifications, { value: 42.5, target: 70 });
    expect(result.value[0]).toEqual({
      attribute: "baseSaturation",
      reason: "belowTarget",
      value: 42.5,
      target: 70,
      unit: "percent",
    });
    expect(result.value).toHaveLength(3);
    expect(result.steps[0]).toEqual({
      kind: "note",
      key: "outOfTarget.belowTarget",
      params: { value: 42.5, target: 70 },
    });
    expect(result.steps).toHaveLength(3);
  });

  it("should not repeat base saturation as an attention class when it is already below target", () => {
    const withBaseSaturation = classifyAll([{ attribute: "baseSaturation", value: 34.6 }], interpretationRules).value;
    const result = findOutOfTarget(withBaseSaturation, { value: 34.6, target: 70 });
    expect(result.value).toEqual([
      { attribute: "baseSaturation", reason: "belowTarget", value: 34.6, target: 70, unit: "percent" },
    ]);
    expect(result.steps).toHaveLength(1);
  });

  it("should keep the base saturation attention class when it meets the target", () => {
    const withBaseSaturation = classifyAll([{ attribute: "baseSaturation", value: 40 }], interpretationRules).value;
    const result = findOutOfTarget(withBaseSaturation, { value: 40, target: 40 });
    expect(result.value).toEqual([
      { attribute: "baseSaturation", reason: "attentionClass", value: 40, classKey: "low", unit: "percent" },
    ]);
  });

  it("should not flag base saturation equal to the target", () => {
    expect(findOutOfTarget([], { value: 70, target: 70 })).toEqual({ value: [], steps: [] });
  });

  it("should not flag base saturation above the target", () => {
    expect(findOutOfTarget([], { value: 70.01, target: 70 }).value).toEqual([]);
  });

  it("should not flag base saturation when its value is unknown", () => {
    expect(findOutOfTarget([], { value: null, target: 70 }).value).toEqual([]);
  });
});
