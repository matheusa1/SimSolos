import { describe, expect, it } from "vitest";
import { initialAnalysisValues, type AnalysisFormValues } from "@/components/analysis/analysis-form-model";
import { addSample } from "./samples-edit";
import { makeSample } from "./sampling-fixtures";
import { createSamplesState, selectedSample, type SamplesState } from "./samples-state";

const COMPLETE: AnalysisFormValues = {
  ...initialAnalysisValues(),
  clayPercent: "30", phosphorus: "5", carbon: "12", phCaCl2: "5", aluminum: "0.1",
  potentialAcidity: "4", calcium: "2", magnesium: "1", potassium: "0.2",
};

const stateOf = (...positions: number[]): SamplesState => createSamplesState(positions.map((n) => makeSample(n)))!;
const namesOf = (state: SamplesState) => state.samples.map((sample) => sample.name);

describe("addSample without a sampling", () => {
  it("CA02: keeps the form data in the first sample and selects a new empty second one", () => {
    const state = addSample(null, COMPLETE, false);
    const [first, second] = state.samples;
    expect(state.samples).toHaveLength(2);
    expect(namesOf(state)).toEqual(["Amostra 1", "Amostra 2"]);
    expect(first).toMatchObject({ origin: "manual", status: "ok", values: COMPLETE, location: null, calculated: [] });
    expect(second).toMatchObject({ origin: "manual", status: "incomplete", values: initialAnalysisValues() });
    expect(state.selectedId).toBe(second!.id);
    expect(first!.id).not.toBe(second!.id);
  });

  it("computes the status of the form data like any other sample", () => {
    const state = addSample(null, { ...COMPLETE, phosphorus: "abc" }, false);
    expect(state.samples[0]?.status).toBe("error");
  });
});

describe("addSample with an open sampling", () => {
  it("CA03: appends an empty manual sample, named after its position, and selects it", () => {
    const state = addSample(stateOf(1, 2), initialAnalysisValues(), false);
    expect(namesOf(state)).toEqual(["Plot 1", "Plot 2", "Amostra 3"]);
    expect(selectedSample(state)).toMatchObject({ origin: "manual", status: "incomplete", name: "Amostra 3" });
  });

  it("CA03: never repeats a default name", () => {
    const taken = createSamplesState([makeSample(1, { name: "Amostra 3" }), makeSample(2)])!;
    expect(selectedSample(addSample(taken, initialAnalysisValues(), false)).name).toBe("Amostra 4");
  });

  it("carries the global V% target into the new sample", () => {
    const values = { ...COMPLETE, targetBaseSaturation: "65" };
    expect(selectedSample(addSample(stateOf(1), values, false)).values.targetBaseSaturation).toBe("65");
  });

  it("CA04: saves the form edits into the previously selected sample", () => {
    const state = addSample(stateOf(1, 2), COMPLETE, false);
    expect(state.samples[0]?.values).toEqual(COMPLETE);
  });

  it("CA04: with the average on the form never overwrites a sample", () => {
    const before = stateOf(1, 2);
    const state = addSample(before, COMPLETE, true);
    expect(state.samples.slice(0, 2)).toEqual(before.samples);
  });

  it("keeps ids unique", () => {
    let state = addSample(stateOf(1), COMPLETE, false);
    state = addSample(state, initialAnalysisValues(), false);
    expect(new Set(state.samples.map((sample) => sample.id)).size).toBe(3);
  });
});
