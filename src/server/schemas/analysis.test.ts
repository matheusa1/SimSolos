import { describe, expect, it } from "vitest";
import { analysisInputSchema, correctionConfigSchema } from "./analysis";
import { parseInput } from "./parse";

const validForm = {
  sandPercent: "40", siltPercent: "30", phosphorus: "8,5", carbon: "20", phCaCl2: "5,1", aluminum: "0,2",
  potentialAcidity: "4,5", calcium: "3", magnesium: "1,2", calciumPlusMagnesium: "", potassium: "0,25",
  potassiumUnit: "cmolc/dm3", targetBaseSaturation: "70",
};
const validConfig = {
  lime: { productId: "dolomiticLime", prnt: "85", caoPercent: "30", mgoPercent: "18" },
  phosphorus: { productId: "tripleSuperphosphate", p2o5Percent: "46", efficiencyPercent: "30", targetMgDm3: "" },
  potassium: { productId: "potassiumChloride", k2oPercent: "60", efficiencyPercent: "70", targetSaturationPercent: "2,5" },
};
const errorsOf = (raw: unknown) => {
  const result = parseInput(analysisInputSchema, raw);
  return result.ok ? {} : result.fieldErrors;
};

describe("analysisInputSchema", () => {
  it("parses required sand and silt, ignoring obsolete clay fields", () => {
    const result = parseInput(analysisInputSchema, { ...validForm, clayBand: "gt15lte35", clayPercent: "30" });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data).toMatchObject({ sandPercent: 40, siltPercent: 30, phosphorus: 8.5 });
  });
  it("requires sand and silt and rejects a texture above 100%", () => {
    expect(errorsOf({ ...validForm, sandPercent: "" })).toEqual({ sandPercent: ["Campo obrigatório"] });
    expect(errorsOf({ ...validForm, siltPercent: "" })).toEqual({ siltPercent: ["Campo obrigatório"] });
    expect(errorsOf({ ...validForm, sandPercent: "70", siltPercent: "31" })).toEqual({
      siltPercent: ["Areia + silte não pode passar de 100%"],
    });
  });
});

describe("correctionConfigSchema", () => {
  it("parses an editable potassium saturation", () => {
    const result = parseInput(correctionConfigSchema, validConfig);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.potassium.targetSaturationPercent).toBe(2.5);
  });
  it("rejects potassium saturation outside 0–100 exclusive", () => {
    for (const value of ["", "0", "100", "101"]) {
      expect(parseInput(correctionConfigSchema, { ...validConfig, potassium: { ...validConfig.potassium, targetSaturationPercent: value } }).ok).toBe(false);
    }
  });
});
