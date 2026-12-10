import { describe, expect, it } from "vitest";
import { initialAnalysisValues } from "../../analysis-form-model";
import type { Sample } from "./sample-types";
import { enterAverage, persistEdits, resolveSelection } from "./samples-average-mode";
import { createSamplesState, selectNext, selectSample } from "./samples-state";

const COMPLETE = { clayPercent: "30", phosphorus: "5", carbon: "12", phCaCl2: "5", aluminum: "0.1", potentialAcidity: "4", calcium: "2", magnesium: "1", potassium: "0.2" };
const FORM = { ...initialAnalysisValues(), ...COMPLETE, targetBaseSaturation: "70" };

function sample(id: string, phosphorus = "5", status: Sample["status"] = "ok"): Sample {
  return { id, name: `Name ${id}`, values: { ...FORM, phosphorus }, origin: "csv", calculated: [], status, location: null };
}

function stateOf(...samples: Sample[]) {
  const state = createSamplesState(samples);
  if (!state) throw new Error("expected state");
  return state;
}

describe("samples average mode", () => {
  it("CA04: enterAverage saves the form edits into the selected sample before averaging", () => {
    const entered = enterAverage(stateOf(sample("a", "5"), sample("b", "9")), { ...FORM, phosphorus: "7" });
    expect(entered?.state.samples[0]?.values.phosphorus).toBe("7");
    expect(entered?.average.values.phosphorus).toBe("8");
    expect(entered?.average).toMatchObject({ used: 2, ignored: 0, total: 2 });
  });

  it("CA04: enterAverage keeps the current V% target", () => {
    const entered = enterAverage(stateOf(sample("a")), { ...FORM, targetBaseSaturation: "60" });
    expect(entered?.average.values.targetBaseSaturation).toBe("60");
  });

  it("CA05: enterAverage returns null when no sample is ok after the edits", () => {
    expect(enterAverage(stateOf(sample("a")), initialAnalysisValues())).toBeNull();
  });

  it("CA05: enterAverage ignores the samples that are not ok", () => {
    const entered = enterAverage(stateOf(sample("a"), sample("b", "5", "incomplete")), FORM);
    expect(entered?.average).toMatchObject({ used: 1, ignored: 1, total: 2 });
  });

  it("CA08: persistEdits saves the form into the sample only with the average off", () => {
    const state = stateOf(sample("a"));
    const edited = { ...FORM, phosphorus: "1" };
    expect(persistEdits(state, edited, false).samples[0]?.values.phosphorus).toBe("1");
    expect(persistEdits(state, edited, true)).toBe(state);
  });

  it("CA08: selecting from the list with the average on always loads, even the same sample", () => {
    const state = stateOf(sample("a"), sample("b"));
    const same = resolveSelection(state, FORM, true, (current) => selectSample(current, "a"));
    expect(same.load).toBe(true);
    expect(same.state.selectedId).toBe("a");
  });

  it("CA08: with the average on the form values are not saved into the sample", () => {
    const state = stateOf(sample("a", "5"), sample("b"));
    const result = resolveSelection(state, { ...FORM, phosphorus: "99" }, true, (current) => selectSample(current, "b"));
    expect(result.state.samples[0]?.values.phosphorus).toBe("5");
    expect(result.state.selectedId).toBe("b");
  });

  it("saves edits and loads only when the selection changes, with the average off", () => {
    const state = stateOf(sample("a"), sample("b"));
    const moved = resolveSelection(state, { ...FORM, phosphorus: "1" }, false, selectNext);
    expect(moved.load).toBe(true);
    expect(moved.state.samples[0]?.values.phosphorus).toBe("1");
    expect(resolveSelection(state, FORM, false, (current) => selectSample(current, "a")).load).toBe(false);
  });
});
