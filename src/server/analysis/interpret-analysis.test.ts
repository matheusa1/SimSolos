import { describe, expect, it } from "vitest";
import { interpretAnalysis } from "./interpret-analysis";

const input = {
  sandPercent: "28", siltPercent: "30", phosphorus: "6,4", carbon: "21", phCaCl2: "4,8", aluminum: "0,45",
  potentialAcidity: "6,2", calcium: "2,10", magnesium: "1,0", calciumPlusMagnesium: "", potassium: "0,18",
  potassiumUnit: "cmolc/dm3", targetBaseSaturation: "70",
};
const config = {
  lime: { productId: "dolomiticLime", prnt: "85", caoPercent: "30", mgoPercent: "18" },
  phosphorus: { productId: "tripleSuperphosphate", p2o5Percent: "46", efficiencyPercent: "30", targetMgDm3: "" },
  potassium: { productId: "potassiumChloride", k2oPercent: "60", efficiencyPercent: "70", targetSaturationPercent: "2,5" },
};
function resultOf(rawInput: unknown = input, rawConfig: unknown = config) {
  const response = interpretAnalysis(rawInput, rawConfig);
  if (!response.ok) throw new Error(JSON.stringify(response.fieldErrors));
  return response.result;
}

describe("interpretAnalysis", () => {
  it("derives clay and its band from sand and silt", () => {
    const result = resultOf();
    expect(result.soil).toMatchObject({ sandPercent: 28, siltPercent: 30, clayPercent: 42, clayBand: "gt35lte60" });
    expect(result.trace.find((group) => group.key === "conversions")?.steps.map((step) => step.key)).toContain("conversions.clayFromTexture");
    expect(result.targets.phosphorusMgDm3).toBe(10);
  });

  it("uses editable V%, PRNT and P targets", () => {
    const result = resultOf(
      { ...input, targetBaseSaturation: "65" },
      { ...config, lime: { ...config.lime, prnt: "80" }, phosphorus: { ...config.phosphorus, targetMgDm3: "12" } },
    );
    expect(result.targets).toMatchObject({ baseSaturation: 65, phosphorusMgDm3: 12, phosphorusDefaultApplied: false });
    expect(result.correction.liming.params.prnt).toBe(80);
  });

  it("derives the K target so final saturation reaches the selected percentage", () => {
    const result = resultOf();
    const finalSaturation = (100 * result.correction.potassium.result.estimatedAfter) / result.scenarioIndicators.potentialCec;
    expect(result.targets.potassiumSaturationPercent).toBe(2.5);
    expect(finalSaturation).toBeCloseTo(2.5, 10);
    expect(result.trace.find((group) => group.key === "potassium")?.steps[0]?.key).toBe("potassium.targetFromSaturation");
  });

  it("converts potassium in mg/dm³ before calculating saturation", () => {
    const result = resultOf({ ...input, potassium: "70,3764", potassiumUnit: "mg/dm3" });
    expect(result.soil.potassium).toBeCloseTo(0.18, 4);
  });
});
