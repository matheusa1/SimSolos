import { describe, expect, it } from "vitest";
import { clayBands } from "./clay-bands";
import { interpretationRules } from "./interpretation-rules";
import { sources } from "./sources";
import { expectContiguousIntervals } from "./test-helpers";

const ruleById = (id: string) => {
  const rule = interpretationRules.find((candidate) => candidate.id === id);
  if (!rule) throw new Error(`Missing rule ${id}`);
  return rule;
};

describe("interpretationRules", () => {
  it("should have unique rule ids", () => {
    const ids = interpretationRules.map((rule) => rule.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(interpretationRules.map((rule) => [rule.id, rule] as const))(
    "should keep the classes of %s ascending and contiguous",
    (_id, rule) => {
      expectContiguousIntervals(rule.classes.map((item) => item.interval));
    },
  );

  it("should have unique class keys within each rule", () => {
    for (const rule of interpretationRules) {
      const keys = rule.classes.map((item) => item.classKey);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });

  it("should reference only known sources", () => {
    for (const rule of interpretationRules) {
      expect(rule.sourceIds.length).toBeGreaterThan(0);
      for (const sourceId of rule.sourceIds) expect(sources).toHaveProperty(sourceId);
    }
  });

  it("should flag every provisional rule for review with a note", () => {
    for (const rule of interpretationRules) {
      expect(rule.needsReview).toBe(true);
      expect(rule.reviewNote).toBe("Provisional values; check against PAULETTI; MOTTA (2019) table.");
    }
  });

  it("should have exactly one phosphorus rule per clay band", () => {
    const phosphorusRules = interpretationRules.filter((rule) => rule.attribute === "phosphorus");
    expect(phosphorusRules.map((rule) => rule.conditions.clayBand).sort()).toEqual(
      clayBands.map((band) => band.key).sort(),
    );
  });

  it("should not condition non-phosphorus rules on clay band", () => {
    for (const rule of interpretationRules.filter((candidate) => candidate.attribute !== "phosphorus")) {
      expect(rule.conditions.clayBand).toBeUndefined();
    }
  });

  it("should have no rules for sand or silt", () => {
    const attributes = interpretationRules.map((rule) => rule.attribute);
    expect(attributes).not.toContain("sand");
    expect(attributes).not.toContain("silt");
  });

  it("should use the clay bands as the classes of the clay rule", () => {
    const clay = ruleById("clay");
    expect(clay.classes.map(({ classKey, interval }) => ({ key: classKey, interval }))).toEqual(clayBands);
    expect(clay.classes.every((item) => item.status === "adequate")).toBe(true);
  });

  it("should use the provisional phosphorus upper bounds per clay band", () => {
    const upperBounds = (id: string) => ruleById(id).classes.map((item) => item.interval.max);
    expect(upperBounds("phosphorus-mehlich1-lte15")).toEqual([6, 12, 18, 25, null]);
    expect(upperBounds("phosphorus-mehlich1-gt15lte35")).toEqual([5, 10, 15, 20, null]);
    expect(upperBounds("phosphorus-mehlich1-gt35lte60")).toEqual([3, 5, 8, 12, null]);
    expect(upperBounds("phosphorus-mehlich1-gt60")).toEqual([2, 3, 4, 6, null]);
  });

  it("should mark low phosphorus classes as attention", () => {
    const statuses = ruleById("phosphorus-mehlich1-lte15").classes.map((item) => [item.classKey, item.status]);
    expect(statuses).toEqual([
      ["veryLow", "attention"],
      ["low", "attention"],
      ["medium", "adequate"],
      ["high", "adequate"],
      ["veryHigh", "adequate"],
    ]);
  });

  it("should classify pH in CaCl2 by acidity level", () => {
    const ph = ruleById("ph-cacl2");
    expect(ph).toMatchObject({ attribute: "phCaCl2", unit: "pH", method: "cacl2", sourceIds: ["raij-1997"] });
    expect(ph.classes.map((item) => [item.classKey, item.interval.max, item.status])).toEqual([
      ["veryHighAcidity", 4.3, "attention"],
      ["highAcidity", 5.0, "attention"],
      ["mediumAcidity", 5.5, "adequate"],
      ["lowAcidity", 6.0, "adequate"],
      ["veryLowAcidity", null, "adequate"],
    ]);
  });

  it("should treat high aluminum as attention and low aluminum as adequate", () => {
    expect(ruleById("aluminum").classes.map((item) => [item.classKey, item.interval.max, item.status])).toEqual([
      ["low", 0.2, "adequate"],
      ["medium", 0.5, "attention"],
      ["high", null, "attention"],
    ]);
  });

  it("should cover each classifiable attribute with the expected unit", () => {
    const units = Object.fromEntries(
      interpretationRules.filter((rule) => rule.attribute !== "phosphorus").map((rule) => [rule.attribute, rule.unit]),
    );
    expect(units).toEqual({
      phCaCl2: "pH",
      potassium: "cmolc/dm3",
      calcium: "cmolc/dm3",
      magnesium: "cmolc/dm3",
      carbon: "g/dm3",
      aluminum: "cmolc/dm3",
      potentialAcidity: "cmolc/dm3",
      baseSaturation: "percent",
      aluminumSaturation: "percent",
      clay: "percent",
    });
  });
});
