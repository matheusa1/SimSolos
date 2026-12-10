import { describe, expect, it } from "vitest";
import { initialAnalysisValues } from "@/components/analysis/analysis-form-model";
import { canDeleteSample, deleteSample, renameSample } from "./samples-edit";
import { makeSample } from "./sampling-fixtures";
import { createSamplesState, selectSample, type SamplesState } from "./samples-state";

const FORM = { ...initialAnalysisValues(), phosphorus: "99" };
const stateOf = (...positions: number[]): SamplesState => createSamplesState(positions.map((n) => makeSample(n)))!;
const idsOf = (state: SamplesState) => state.samples.map((sample) => sample.id);

describe("renameSample", () => {
  it("CA05: renames a sample with the trimmed name", () => {
    const state = renameSample(stateOf(1, 2), "sample-2", "  Baixada  ");
    expect(state.samples.map((sample) => sample.name)).toEqual(["Plot 1", "Baixada"]);
  });

  it.each(["", "   "])("CA05: refuses the blank name %j, keeping the previous one", (name) => {
    const before = stateOf(1);
    expect(renameSample(before, "sample-1", name)).toBe(before);
  });
});

describe("deleteSample", () => {
  it("CA06: removing the selected sample selects the next one", () => {
    const state = deleteSample(selectSample(stateOf(1, 2, 3), "sample-2"), "sample-2", FORM, false);
    expect(idsOf(state)).toEqual(["sample-1", "sample-3"]);
    expect(state.selectedId).toBe("sample-3");
  });

  it("CA06: removing the selected last sample selects the previous one", () => {
    const state = deleteSample(selectSample(stateOf(1, 2), "sample-2"), "sample-2", FORM, false);
    expect(state.selectedId).toBe("sample-1");
  });

  it("CA04: removing another sample keeps the selection and its form edits", () => {
    const state = deleteSample(stateOf(1, 2), "sample-2", FORM, false);
    expect(state.selectedId).toBe("sample-1");
    expect(state.samples[0]?.values).toEqual(FORM);
  });

  it("CA04: with the average on the form never overwrites a sample", () => {
    const state = deleteSample(stateOf(1, 2), "sample-2", FORM, true);
    expect(state.samples).toEqual([makeSample(1)]);
  });

  it("CA06: the only sample cannot be removed", () => {
    const before = stateOf(1);
    expect(canDeleteSample(before)).toBe(false);
    expect(canDeleteSample(stateOf(1, 2))).toBe(true);
    expect(idsOf(deleteSample(before, "sample-1", FORM, false))).toEqual(["sample-1"]);
  });

  it("ignores an unknown id", () => {
    expect(idsOf(deleteSample(stateOf(1, 2), "nope", FORM, false))).toEqual(["sample-1", "sample-2"]);
  });
});
