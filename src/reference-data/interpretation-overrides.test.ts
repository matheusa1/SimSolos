import { describe, expect, it } from "vitest";
import { interpretationRules } from "./interpretation-rules";
import {
  applyOverrides,
  boundLimitsOf,
  findBoundsIssues,
  isEditableRule,
  sanitizeOverrides,
  upperBoundsOf,
} from "./interpretation-overrides";
import { expectContiguousIntervals } from "./test-helpers";

const ruleById = (id: string) => {
  const rule = interpretationRules.find((candidate) => candidate.id === id);
  if (!rule) throw new Error(`Missing rule ${id}`);
  return rule;
};

const ph = ruleById("ph-cacl2");

describe("isEditableRule", () => {
  it("should allow every rule except clay", () => {
    const editable = interpretationRules.filter(isEditableRule).map((rule) => rule.id);
    expect(editable).not.toContain("clay");
    expect(editable).toHaveLength(interpretationRules.length - 1);
  });
});

describe("upperBoundsOf", () => {
  it("should list the upper bounds of every class but the last", () => {
    expect(upperBoundsOf(ph)).toEqual([4.3, 5.0, 5.5, 6.0]);
  });
});

describe("boundLimitsOf", () => {
  it("should require pH above 0 and up to 14", () => {
    expect(boundLimitsOf(ph)).toEqual({ min: 0, minInclusive: false, max: 14 });
  });

  it("should cap percent attributes at 100", () => {
    expect(boundLimitsOf(ruleById("base-saturation"))).toEqual({ min: 0, max: 100 });
  });

  it("should only require non-negative values for contents", () => {
    expect(boundLimitsOf(ruleById("potassium"))).toEqual({ min: 0 });
  });
});

describe("findBoundsIssues", () => {
  it("should accept ascending bounds within limits", () => {
    expect(findBoundsIssues(ph, [4.5, 5, 5.5, 6])).toEqual([]);
  });

  it("should report a wrong number of bounds", () => {
    expect(findBoundsIssues(ph, [4.5, 5])).toEqual([{ index: null, kind: "wrongCount" }]);
  });

  it("should report values outside the attribute limits", () => {
    expect(findBoundsIssues(ph, [0, 5, 5.5, 15])).toEqual([
      { index: 0, kind: "outOfRange" },
      { index: 3, kind: "outOfRange" },
    ]);
  });

  it("should report a bound not greater than the previous one", () => {
    expect(findBoundsIssues(ph, [4.3, 4.0, 4.0, 6])).toEqual([
      { index: 1, kind: "notAscending" },
      { index: 2, kind: "notAscending" },
    ]);
  });

  it("should report more decimals than the unit displays", () => {
    expect(findBoundsIssues(ph, [4.35, 5, 5.5, 6])).toEqual([{ index: 0, kind: "tooManyDecimals" }]);
    expect(findBoundsIssues(ruleById("potassium"), [0.075, 0.12, 0.21, 0.45])).toEqual([
      { index: 0, kind: "tooManyDecimals" },
    ]);
    expect(findBoundsIssues(ruleById("potassium"), [0.07, 0.12, 0.21, 0.45])).toEqual([]);
  });

  it("should reject non-finite numbers", () => {
    expect(findBoundsIssues(ph, [Number.NaN, 5, 5.5, 6])).toEqual([{ index: 0, kind: "outOfRange" }]);
  });
});

describe("applyOverrides", () => {
  it("should return the default rules untouched without overrides", () => {
    expect(applyOverrides(interpretationRules, {})).toEqual(interpretationRules);
  });

  it("should rebuild the intervals of the customized rule only", () => {
    const rules = applyOverrides(interpretationRules, { "ph-cacl2": [4.8, 5.2, 5.6, 6.2] });
    const custom = rules.find((rule) => rule.id === "ph-cacl2");
    expect(custom?.classes.map((item) => item.interval)).toEqual([
      { min: null, max: 4.8 },
      { min: 4.8, max: 5.2 },
      { min: 5.2, max: 5.6 },
      { min: 5.6, max: 6.2 },
      { min: 6.2, max: null },
    ]);
    expectContiguousIntervals(custom?.classes.map((item) => item.interval) ?? []);
    expect(custom?.classes.map((item) => item.status)).toEqual(ph.classes.map((item) => item.status));
    expect(rules.find((rule) => rule.id === "potassium")).toBe(ruleById("potassium"));
  });
});

describe("sanitizeOverrides", () => {
  it("should keep only valid entries of editable rules", () => {
    const raw = {
      "ph-cacl2": [4.5, 5, 5.5, 6],
      potassium: [1, 2],
      clay: [20, 40, 60],
      unknown: [1, 2],
      calcium: "abc",
      magnesium: [0.4, 0.3],
    };
    expect(sanitizeOverrides(interpretationRules, raw)).toEqual({ "ph-cacl2": [4.5, 5, 5.5, 6] });
  });

  it("should drop entries equal to the default", () => {
    expect(sanitizeOverrides(interpretationRules, { "ph-cacl2": [4.3, 5, 5.5, 6] })).toEqual({});
  });

  it.each([null, undefined, "x", 3, [1, 2]])("should ignore a non-object value (%s)", (raw) => {
    expect(sanitizeOverrides(interpretationRules, raw)).toEqual({});
  });
});
