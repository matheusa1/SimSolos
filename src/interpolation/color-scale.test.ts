import { describe, expect, it } from "vitest";

import { interpretationRules } from "@/reference-data";

import { buildColorScale, classAt, hasScale, SCALE_ELEMENTS, stepExpression } from "./color-scale";

const RULE_ATTRIBUTE: Record<string, string> = {
  phosphorus: "phosphorus",
  phCaCl2: "phCaCl2",
  potassium: "potassium",
  calcium: "calcium",
  magnesium: "magnesium",
  carbon: "carbon",
  aluminum: "aluminum",
  potentialAcidity: "potentialAcidity",
  clayPercent: "clay",
};

function ruleCutoffs(attribute: string, clayBand?: string): number[] {
  const rule = interpretationRules.find(
    (r) => r.attribute === attribute && (!clayBand || r.conditions.clayBand === clayBand),
  );
  return rule!.classes.slice(1).map((c) => c.interval.min!);
}

describe("color scale", () => {
  it("lists the elements that have a scale and rejects the others", () => {
    expect([...SCALE_ELEMENTS].sort()).toEqual(Object.keys(RULE_ATTRIBUTE).sort());
    expect(hasScale("sandPercent")).toBe(false);
    expect(hasScale("calciumPlusMagnesium")).toBe(false);
    expect(hasScale("potassium")).toBe(true);
  });

  it("CA05: cutoffs of every element match the default interpretation rules", () => {
    for (const [element, attribute] of Object.entries(RULE_ATTRIBUTE)) {
      const scale = buildColorScale(element, 30)!;
      const band = element === "phosphorus" ? "gt15lte35" : undefined;
      expect(scale.cutoffs).toEqual(ruleCutoffs(attribute, band));
      expect(scale.classes.length).toBe(scale.cutoffs.length + 1);
    }
  });

  it("CA05: phosphorus cutoffs change with the mean clay band", () => {
    expect(buildColorScale("phosphorus", 10)!.cutoffs).toEqual(ruleCutoffs("phosphorus", "lte15"));
    expect(buildColorScale("phosphorus", 70)!.cutoffs).toEqual(ruleCutoffs("phosphorus", "gt60"));
    expect(buildColorScale("phosphorus", null)!.cutoffs).toEqual(ruleCutoffs("phosphorus", "gt15lte35"));
  });

  it("other elements ignore clay", () => {
    expect(buildColorScale("potassium", 10)).toEqual(buildColorScale("potassium", 70));
  });

  it("returns null for an element without rule", () => {
    expect(buildColorScale("sandPercent", 30)).toBeNull();
  });

  it("CA07: colors have one more entry than cutoffs, are hex and share positions", () => {
    const scale = buildColorScale("phCaCl2", null)!;
    expect(scale.colors.length).toBe(scale.cutoffs.length + 1);
    expect(scale.colors.every((c) => /^#[0-9a-f]{6}$/i.test(c))).toBe(true);
    expect(buildColorScale("potassium", null)!.colors[0]).toBe(buildColorScale("clayPercent", null)!.colors[0]);
    expect(buildColorScale("potassium", null)!.colors).toEqual(buildColorScale("phCaCl2", null)!.colors);
  });

  it("exposes unit and class keys", () => {
    const scale = buildColorScale("potassium", null)!;
    expect(scale.unit).toBe("cmolc/dm3");
    expect(scale.classes[0]).toMatchObject({ classKey: "veryLow", min: null, max: 0.06 });
  });

  it("CA07: builds the MapLibre step expression", () => {
    const scale = buildColorScale("potassium", null)!;
    const expr = stepExpression(scale);
    expect(expr.slice(0, 3)).toEqual(["step", ["get", "value"], scale.colors[0]]);
    expect(expr.length).toBe(2 + 1 + scale.cutoffs.length * 2);
    expect(expr[4]).toBe(scale.colors[1]);
    expect(expr[3] as number).toBeCloseTo(scale.cutoffs[0]!, 6);
  });

  it("CA09: classAt uses (min; max] like the classification", () => {
    const scale = buildColorScale("potassium", null)!;
    expect(classAt(scale, 0.06).classKey).toBe("veryLow");
    expect(classAt(scale, 0.0601).classKey).toBe("low");
    expect(classAt(scale, 0).classKey).toBe("veryLow");
    expect(classAt(scale, 99).classKey).toBe("veryHigh");
  });

  it("the step expression colors a value on a cutoff like classAt does", () => {
    const scale = buildColorScale("potassium", null)!;
    const expr = stepExpression(scale);
    const cut = expr[3] as number;
    expect(cut).toBeGreaterThan(scale.cutoffs[0]!);
    expect(0.06 < cut).toBe(true);
  });
});
