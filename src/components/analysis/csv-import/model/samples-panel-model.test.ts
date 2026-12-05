import { describe, expect, it } from "vitest";
import { initialAnalysisValues } from "../../analysis-form-model";
import type { Sample } from "./sample-types";
import { samplesPanelModel } from "./samples-panel-model";
import { createSamplesState, selectNext } from "./samples-state";

const COMPLETE = { clayPercent: "30", phosphorus: "5", carbon: "12", phCaCl2: "5", aluminum: "0.1", potentialAcidity: "4", calcium: "2", magnesium: "1", potassium: "0.2" };
const FORM = { ...initialAnalysisValues(), ...COMPLETE };

function sample(id: string, status: Sample["status"] = "ok"): Sample {
  return { id, name: `Name ${id}`, values: initialAnalysisValues(), origin: "csv", calculated: [], status, location: null };
}

function stateOf(...samples: Sample[]) {
  const state = createSamplesState(samples);
  if (!state) throw new Error("expected state");
  return state;
}

describe("samples panel model", () => {
  it("CA15: lists every sample, marking pending and error ones", () => {
    const model = samplesPanelModel(stateOf(sample("a"), sample("b", "incomplete"), sample("c", "error")), FORM, false);
    expect(model.options).toEqual([
      { value: "a", name: "Name a", status: "ok" },
      { value: "b", name: "Name b", status: "incomplete" },
      { value: "c", name: "Name c", status: "error" },
    ]);
    expect(model.pending).toBe(2);
    expect(model.selectedId).toBe("a");
  });

  it("describes the position and navigation limits", () => {
    const first = samplesPanelModel(stateOf(sample("a"), sample("b")), FORM, false);
    expect(first).toMatchObject({ canPrevious: false, canNext: true, announcement: "Amostra 1 de 2: Name a" });
    const last = samplesPanelModel(selectNext(stateOf(sample("a"), sample("b"))), FORM, false);
    expect(last).toMatchObject({ canPrevious: true, canNext: false, announcement: "Amostra 2 de 2: Name b" });
  });

  it("CA10: derives status and pending live from the form values, without changing the state", () => {
    const state = stateOf(sample("a"));
    const cleared = samplesPanelModel(state, initialAnalysisValues(), false);
    expect(cleared.pending).toBe(1);
    expect(cleared.options[0]).toMatchObject({ name: "Name a", status: "incomplete" });
    expect(cleared.announcement).toBe("Amostra 1 de 1: Name a \u2014 1 com pendência");
    expect(state.samples[0]?.status).toBe("ok");
    expect(samplesPanelModel(state, FORM, false).pending).toBe(0);
  });
});

describe("samples panel model average", () => {
  const three = () => stateOf(sample("a"), sample("b", "incomplete"), sample("c", "error"));

  it("CA05: counts used and ignored samples; available only with an ok sample", () => {
    expect(samplesPanelModel(three(), FORM, false).average).toEqual({ active: false, available: true, used: 1, ignored: 2, total: 3 });
    const none = samplesPanelModel(stateOf(sample("b", "incomplete")), initialAnalysisValues(), false);
    expect(none.average).toMatchObject({ available: false, used: 0, ignored: 1 });
  });

  it("CA05: live edits of the current sample count only with the average off", () => {
    const off = samplesPanelModel(stateOf(sample("a")), initialAnalysisValues(), false);
    expect(off.average).toMatchObject({ used: 0, ignored: 1 });
    const on = samplesPanelModel(stateOf(sample("a")), initialAnalysisValues(), true);
    expect(on.average).toMatchObject({ active: true, used: 1, ignored: 0 });
    expect(on.pending).toBe(0);
  });

  it("CA09/CA11: with the average on, navigation is off and the announcement describes the average", () => {
    const model = samplesPanelModel(stateOf(sample("a"), sample("b")), FORM, true);
    expect(model).toMatchObject({ canPrevious: false, canNext: false, announcement: "Média das amostras ativada: 2 de 2 amostras" });
    expect(samplesPanelModel(stateOf(sample("a"), sample("b")), FORM, false).canNext).toBe(true);
  });
});
