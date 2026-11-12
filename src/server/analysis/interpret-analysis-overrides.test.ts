import { describe, expect, it } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import { interpretAnalysis, type AnalysisResult } from "./interpret-analysis";

const input = {
  clayBand: "gt35lte60",
  phosphorus: "4",
  carbon: "18",
  phCaCl2: "4,6",
  aluminum: "0,4",
  potentialAcidity: "5,8",
  calcium: "2,1",
  magnesium: "0,7",
  potassium: "0,15",
  potassiumUnit: "cmolc/dm3",
  targetBaseSaturation: "70",
};

const config = {
  lime: { productId: "dolomiticLime", prnt: "85", caoPercent: "30", mgoPercent: "18" },
  phosphorus: { productId: "tripleSuperphosphate", p2o5Percent: "46", efficiencyPercent: "30", targetMgDm3: "" },
  potassium: { productId: "potassiumChloride", k2oPercent: "60", efficiencyPercent: "70", targetCmolcDm3: "" },
};

function resultOf(overrides?: unknown): AnalysisResult {
  const response = interpretAnalysis(input, config, overrides);
  if (!response.ok) throw new Error(JSON.stringify(response.fieldErrors));
  return response.result;
}

const classOf = (result: AnalysisResult, attribute: string) =>
  result.classifications.find((item) => item.attribute === attribute)?.classKey;

const afterClassOf = (result: AnalysisResult, attribute: string) =>
  result.comparison.find((row) => row.attribute === attribute)?.afterClass?.classKey;

const classificationNotes = (result: AnalysisResult) =>
  (result.trace.find((group) => group.key === "classification")?.steps ?? []).filter((step) => step.kind === "note");

describe("interpretAnalysis — customized interpretation table", () => {
  it("should keep the default result when no customization is sent", () => {
    expect(resultOf()).toEqual(resultOf({}));
    expect(classOf(resultOf(), "phCaCl2")).toBe("highAcidity");
    expect(resultOf().customizedAttributes).toEqual([]);
    expect(classificationNotes(resultOf())).toEqual([]);
  });

  it("should classify with the customized bounds", () => {
    const result = resultOf({ "ph-cacl2": [4.8, 5.2, 5.6, 6.2] });
    expect(classOf(result, "phCaCl2")).toBe("veryHighAcidity");
    expect(result.customizedAttributes).toEqual(["phCaCl2"]);
  });

  it("should use the customized bounds after the correction too", () => {
    const standard = resultOf();
    const custom = resultOf({ potassium: [0.1, 0.2, 0.3, 0.6] });
    expect(classOf(custom, "potassium")).toBe("low");
    expect(afterClassOf(standard, "potassium")).not.toBe(afterClassOf(custom, "potassium"));
  });

  it("should only report customized rules used by this analysis", () => {
    const result = resultOf({ "phosphorus-mehlich1-lte15": [7, 13, 19, 26] });
    expect(result.customizedAttributes).toEqual([]);
  });

  it("should register a trace note for every customized attribute", () => {
    const result = resultOf({ "ph-cacl2": [4.8, 5.2, 5.6, 6.2], potassium: [0.1, 0.2, 0.3, 0.6] });
    expect(classificationNotes(result)).toEqual([
      { kind: "note", key: "classification.customizedRule", params: { attribute: "phCaCl2" } },
      { kind: "note", key: "classification.customizedRule", params: { attribute: "potassium" } },
    ]);
  });

  it("should reject invalid customizations as a report error", () => {
    const response = interpretAnalysis(input, config, { "ph-cacl2": [5, 4.5, 5.5, 6] });
    expect(response.ok).toBe(false);
    if (!response.ok) {
      expect(response.fieldErrors.input.interpretationOverrides).toEqual([
        ptBR.validation.invalidInterpretationOverrides,
      ]);
    }
  });
});
