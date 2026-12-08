import { describe, expect, it } from "vitest";
import { initialAnalysisValues } from "../../analysis-form-model";
import { makeSample, makeState } from "./sampling-fixtures";
import { detachedState } from "./sampling-form-detach";
import { editedState } from "./sampling-sync-snapshot";
import { enterAverage, resolveSelection } from "./samples-average-mode";
import { samplesPanelModel } from "./samples-panel-model";
import { selectSample } from "./samples-state";

const base = makeState([makeSample(1, { location: { lng: 1, lat: 2 } }), makeSample(2)])!;
const cleared = initialAnalysisValues();
const typed = { ...base.samples[0]!.values, phosphorus: "99" };

describe("a cleared form with a sampling open", () => {
  it("keeps what was typed before clearing in the selected sample", () => {
    expect(detachedState(base, typed, false).samples[0]!.values.phosphorus).toBe("99");
  });

  it("takes nothing from the form when it showed no sample", () => {
    expect(detachedState(base, cleared, true)).toBe(base);
  });

  it("is not applied to what is saved", () => {
    expect(editedState(base, cleared, true)).toBe(base);
  });

  it("does not empty the sample on a later selection, and loads the chosen one", () => {
    const result = resolveSelection(base, cleared, true, (current) => selectSample(current, "sample-1"));
    expect(result.state.samples).toEqual(base.samples);
    expect(result.load).toBe(true);
  });

  it("does not empty the sample when the average is turned on", () => {
    expect(enterAverage(base, cleared, true)!.state.samples).toEqual(base.samples);
  });

  it("does not change what the panel shows", () => {
    const model = samplesPanelModel(base, cleared, false, true);
    expect(model.pending).toBe(0);
    expect(model.canNext).toBe(true);
  });
});
