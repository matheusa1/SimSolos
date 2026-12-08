import { describe, expect, it } from "vitest";
import { initialAnalysisValues, type AnalysisFormValues } from "../../analysis-form-model";
import {
  canSelectNext,
  canSelectPrevious,
  createSamplesState,
  discardSamples,
  replaceSamples,
  sampleCounts,
  selectedIndex,
  selectedSample,
  selectNext,
  selectPrevious,
  selectSample,
  updateSelectedValues,
} from "./samples-state";
import type { Sample } from "./sample-types";

const COMPLETE: Partial<AnalysisFormValues> = {
  clayPercent: "30", phosphorus: "5", carbon: "12", phCaCl2: "5", aluminum: "0.1",
  potentialAcidity: "4", calcium: "2", magnesium: "1", potassium: "0.2",
};

function sample(id: string, overrides: Partial<Sample> = {}, values: Partial<AnalysisFormValues> = COMPLETE): Sample {
  return { id, name: `Name ${id}`, values: { ...initialAnalysisValues(), ...values }, origin: "csv", calculated: [], status: "ok", location: null, ...overrides };
}

function stateOf(...samples: Sample[]) {
  const state = createSamplesState(samples);
  if (!state) throw new Error("expected state");
  return state;
}

describe("samples state", () => {
  it("CA15: selects the first sample and returns null for an empty list", () => {
    expect(selectedSample(stateOf(sample("a"), sample("b"))).id).toBe("a");
    expect(createSamplesState([])).toBeNull();
  });

  it("selects by id and ignores unknown ids", () => {
    const state = stateOf(sample("a"), sample("b"));
    expect(selectedSample(selectSample(state, "b")).id).toBe("b");
    expect(selectSample(state, "zzz")).toBe(state);
  });

  it("CA16: moves to next and previous without wrapping", () => {
    const state = stateOf(sample("a"), sample("b"));
    expect(canSelectPrevious(state)).toBe(false);
    expect(selectPrevious(state)).toBe(state);
    const last = selectNext(state);
    expect(selectedIndex(last)).toBe(1);
    expect(canSelectNext(last)).toBe(false);
    expect(selectNext(last)).toBe(last);
    expect(selectedSample(selectPrevious(last)).id).toBe("a");
  });

  it("CT14: keeps an edit when switching samples and coming back", () => {
    const state = stateOf(sample("a"), sample("b"));
    const edited = updateSelectedValues(state, { ...selectedSample(state).values, phosphorus: "9" });
    const back = selectSample(selectSample(edited, "b"), "a");
    expect(selectedSample(back).values.phosphorus).toBe("9");
    expect(selectedSample(selectSample(edited, "b")).values.phosphorus).toBe("5");
  });

  it("removes an edited calculated field from calculated", () => {
    const state = stateOf(sample("a", { calculated: ["carbon", "calcium"] }));
    const edited = updateSelectedValues(state, { ...selectedSample(state).values, carbon: "20" });
    expect(selectedSample(edited).calculated).toEqual(["calcium"]);
  });

  it("fixing 'abc' to a number clears the error status", () => {
    const bad = sample("a", { status: "error" }, { ...COMPLETE, phosphorus: "abc" });
    const state = stateOf(bad);
    expect(selectedSample(updateSelectedValues(state, { ...bad.values, phosphorus: "45" })).status).toBe("ok");
    const incomplete = sample("b", { status: "error" }, { ...COMPLETE, phosphorus: "abc", carbon: "" });
    const fixed = updateSelectedValues(stateOf(incomplete), { ...incomplete.values, phosphorus: "45" });
    expect(selectedSample(fixed).status).toBe("incomplete");
  });

  it("typing text in a numeric field turns the status into error", () => {
    const state = stateOf(sample("a"));
    const edited = updateSelectedValues(state, { ...selectedSample(state).values, carbon: "abc" });
    expect(selectedSample(edited).status).toBe("error");
  });

  it("CT10: filling the missing clay completes an incomplete sample", () => {
    const partial = sample("a", { status: "incomplete" }, { ...COMPLETE, clayPercent: "" });
    const edited = updateSelectedValues(stateOf(partial), { ...partial.values, clayPercent: "30" });
    expect(selectedSample(edited).status).toBe("ok");
  });

  it("counts total and pending samples", () => {
    const state = stateOf(sample("a"), sample("b", { status: "incomplete" }), sample("c", { status: "error" }));
    expect(sampleCounts(state)).toEqual({ total: 3, pending: 2 });
  });

  it("CA18: discard returns null and replace swaps the whole sampling", () => {
    expect(discardSamples()).toBeNull();
    const replaced = replaceSamples([sample("x"), sample("y")]);
    expect(replaced?.samples.map((item) => item.id)).toEqual(["x", "y"]);
    expect(replaced && selectedSample(replaced).id).toBe("x");
    expect(replaceSamples([])).toBeNull();
  });
});
