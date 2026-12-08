import { describe, expect, it } from "vitest";
import { initialAnalysisValues } from "../../analysis-form-model";
import { activeCalculated, shouldInterpret, valuesForSample } from "./samples-load";
import type { Sample } from "./sample-types";

function sample(overrides: Partial<Sample> = {}): Sample {
  const values = { ...initialAnalysisValues(), carbon: "12", clayPercent: "30" };
  return { id: "a", name: "A", values, origin: "csv", calculated: ["carbon"], status: "ok", location: null, ...overrides };
}

describe("samples load", () => {
  it("CA17: applies the current global V% target over the sample values", () => {
    const loaded = valuesForSample(sample().values, "70");
    expect(loaded.targetBaseSaturation).toBe("70");
    expect(loaded.carbon).toBe("12");
  });

  it("does not mutate the sample values", () => {
    const original = sample();
    valuesForSample(original.values, "99");
    expect(original.values.targetBaseSaturation).not.toBe("99");
  });

  it("interprets automatically valid and invalid samples, but not incomplete ones", () => {
    expect(shouldInterpret(sample({ status: "ok" }))).toBe(true);
    expect(shouldInterpret(sample({ status: "incomplete" }))).toBe(false);
    expect(shouldInterpret(sample({ status: "error" }))).toBe(true);
  });

  it("CA07: keeps a field as calculated until the user edits it", () => {
    const current = sample();
    expect(activeCalculated(current, current.values)).toEqual(["carbon"]);
    expect(activeCalculated(current, { ...current.values, carbon: "13" })).toEqual([]);
  });
});
