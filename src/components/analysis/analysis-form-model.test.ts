import { describe, expect, it } from "vitest";
import { analysisInputSchema } from "@/server/schemas/analysis";
import {
  ANALYSIS_FIELDS,
  analysisFieldSpecs,
  clayBandOptions,
  initialAnalysisValues,
  potassiumUnitOptions,
  setAnalysisField,
  toRawInput,
} from "./analysis-form-model";

describe("initialAnalysisValues", () => {
  it("starts every report field empty, without presumed values", () => {
    const values = initialAnalysisValues();
    const presumed = ANALYSIS_FIELDS.filter((name) => !["potassiumUnit", "targetBaseSaturation"].includes(name));
    for (const name of presumed) expect(values[name]).toBe("");
  });

  it("defaults potassium to cmolc/dm³ and the V% target to the reference 70", () => {
    const values = initialAnalysisValues();
    expect(values.potassiumUnit).toBe("cmolc/dm3");
    expect(values.targetBaseSaturation).toBe("70");
  });
});

describe("setAnalysisField", () => {
  it("returns a new object with only the field changed", () => {
    const values = initialAnalysisValues();
    const next = setAnalysisField(values, "phosphorus", "12,5");
    expect(next.phosphorus).toBe("12,5");
    expect(values.phosphorus).toBe("");
    expect(next.carbon).toBe(values.carbon);
  });
});

describe("toRawInput", () => {
  it("sends every field exactly as typed", () => {
    const values = setAnalysisField(initialAnalysisValues(), "phCaCl2", "5,1");
    expect(toRawInput(values)).toEqual(values);
    expect(toRawInput(values)).not.toBe(values);
  });

  it("is accepted by the server schema when the report is filled", () => {
    const filled = {
      ...initialAnalysisValues(),
      clayBand: "gt15lte35",
      phosphorus: "8",
      carbon: "20",
      phCaCl2: "4,8",
      aluminum: "0,3",
      potentialAcidity: "5",
      calcium: "2,5",
      magnesium: "1",
      potassium: "0,2",
    };
    expect(analysisInputSchema.safeParse(toRawInput(filled)).success).toBe(true);
  });
});

describe("field specs", () => {
  it("lists every form field once, in display order", () => {
    expect(analysisFieldSpecs().map((spec) => spec.name)).toEqual([...ANALYSIS_FIELDS]);
  });

  it("marks only the fields the server always requires", () => {
    const required = analysisFieldSpecs()
      .filter((spec) => spec.required)
      .map((spec) => spec.name);
    expect(required).toEqual([
      "clayBand",
      "phosphorus",
      "carbon",
      "phCaCl2",
      "aluminum",
      "potentialAcidity",
      "potassium",
      "potassiumUnit",
      "targetBaseSaturation",
    ]);
  });

  it("offers the clay bands and both potassium units", () => {
    expect(clayBandOptions().map((option) => option.value)).toEqual(["lte15", "gt15lte35", "gt35lte60", "gt60"]);
    expect(potassiumUnitOptions()).toEqual([
      { value: "cmolc/dm3", label: "cmolc/dm³" },
      { value: "mg/dm3", label: "mg/dm³" },
    ]);
  });
});
