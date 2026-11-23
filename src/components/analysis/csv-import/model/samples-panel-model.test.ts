import { describe, expect, it } from "vitest";
import { initialAnalysisValues } from "../../analysis-form-model";
import type { Sample } from "./sample-types";
import { samplesPanelModel } from "./samples-panel-model";
import { createSamplesState, selectNext } from "./samples-state";

const COMPLETE = { clayPercent: "30", phosphorus: "5", carbon: "12", phCaCl2: "5", aluminum: "0.1", potentialAcidity: "4", calcium: "2", magnesium: "1", potassium: "0.2" };
const FORM = { ...initialAnalysisValues(), ...COMPLETE };

function sample(id: string, status: Sample["status"] = "ok"): Sample {
  return { id, name: `Name ${id}`, values: initialAnalysisValues(), calculated: [], status };
}

function stateOf(...samples: Sample[]) {
  const state = createSamplesState(samples);
  if (!state) throw new Error("expected state");
  return state;
}

describe("samples panel model", () => {
  it("CA15: lists every sample, marking pending and error ones", () => {
    const model = samplesPanelModel(stateOf(sample("a"), sample("b", "incomplete"), sample("c", "error")), FORM);
    expect(model.options).toEqual([
      { value: "a", label: "Name a" },
      { value: "b", label: "Name b (Incompleta)" },
      { value: "c", label: "Name c (Com erro)" },
    ]);
    expect(model.pending).toBe(2);
    expect(model.selectedId).toBe("a");
  });

  it("describes the position and navigation limits", () => {
    const first = samplesPanelModel(stateOf(sample("a"), sample("b")), FORM);
    expect(first).toMatchObject({ canPrevious: false, canNext: true, announcement: "Amostra 1 de 2: Name a" });
    const last = samplesPanelModel(selectNext(stateOf(sample("a"), sample("b"))), FORM);
    expect(last).toMatchObject({ canPrevious: true, canNext: false, announcement: "Amostra 2 de 2: Name b" });
  });

  it("CA10: derives status and pending live from the form values, without changing the state", () => {
    const state = stateOf(sample("a"));
    const cleared = samplesPanelModel(state, initialAnalysisValues());
    expect(cleared.pending).toBe(1);
    expect(cleared.options[0]?.label).toBe("Name a (Incompleta)");
    expect(cleared.announcement).toBe("Amostra 1 de 1: Name a \u2014 1 com pendência");
    expect(state.samples[0]?.status).toBe("ok");
    expect(samplesPanelModel(state, FORM).pending).toBe(0);
  });
});
