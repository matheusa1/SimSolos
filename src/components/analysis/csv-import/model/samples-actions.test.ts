import { describe, expect, it } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import { initialAnalysisValues } from "../../analysis-form-model";
import { addedSample, emptyFormValues, liveSourceSample, newSamplingMessage, removedSample, renamedSample, replaceDescription } from "./samples-actions";
import { shouldInterpret } from "./samples-load";
import { selectedSample, selectSample } from "./samples-state";
import { makeSample, makeState } from "./sampling-fixtures";

const base = makeState([makeSample(1), makeSample(2)])!;
const typed = { ...base.samples[0]!.values, phosphorus: "99" };
const screen = (overrides = {}) => ({ state: base, values: typed, averageMode: false, formDetached: false, ...overrides });
const complete = {
  ...initialAnalysisValues(),
  clayPercent: "35",
  phosphorus: "10",
  carbon: "12",
  phCaCl2: "5",
  aluminum: "0",
  potentialAcidity: "3",
  potassium: "0.2",
  calciumPlusMagnesium: "3",
};
const point = { lng: -47, lat: -22 };
const manual = makeState([makeSample(1, { origin: "manual", values: complete, location: point })])!;

describe("addedSample", () => {
  it("CA02: without a sampling the form is the first sample, an empty second one is selected and it is born", () => {
    const { state, born } = addedSample(screen({ state: null }))!;
    expect(born).toBe(true);
    expect(state.samples).toHaveLength(2);
    expect(state.samples[0]!.values.phosphorus).toBe("99");
    expect(state.selectedId).toBe(state.samples[1]!.id);
    expect(shouldInterpret(selectedSample(state))).toBe(false);
  });

  it("CA03: appends an empty sample to the open sampling, keeping the form edits", () => {
    const { state, born } = addedSample(screen())!;
    expect(born).toBe(false);
    expect(state.samples).toHaveLength(3);
    expect(state.samples[0]!.values.phosphorus).toBe("99");
    expect(state.selectedId).toBe(state.samples[2]!.id);
  });

  it.each([{ averageMode: true }, { formDetached: true }])("never writes a form that shows no sample into one (%j)", (flags) => {
    expect(addedSample(screen(flags))!.state.samples[0]!.values.phosphorus).toBe("12");
  });
});

describe("removedSample", () => {
  it("CA06: removing the selected sample selects a neighbour and loads it", () => {
    const result = removedSample(screen(), "sample-1")!;
    expect(result.state.selectedId).toBe("sample-2");
    expect(result.load).toBe(true);
  });

  it("CA06: removing another one keeps the form as it is", () => {
    const result = removedSample(screen(), "sample-2")!;
    expect(result.load).toBe(false);
    expect(result.state.samples[0]!.values.phosphorus).toBe("99");
  });

  it("CA06: with the average on the selected sample is loaded, so the average leaves", () => {
    const result = removedSample(screen({ averageMode: true }), "sample-2")!;
    expect(result.load).toBe(true);
    expect(result.state.samples[0]!.values.phosphorus).toBe("12");
  });

  it("CA06: a cleared form is not written into the sample", () => {
    expect(removedSample(screen({ formDetached: true }), "sample-2")!.state.samples[0]!.values.phosphorus).toBe("12");
  });

  it("CA06: refuses the last sample, an unknown id and a screen without sampling", () => {
    expect(removedSample(screen({ state: manual }), "sample-1")).toBeNull();
    expect(removedSample(screen(), "nope")).toBeNull();
    expect(removedSample(screen({ state: null }), "sample-1")).toBeNull();
  });
});

describe("renamedSample", () => {
  it("CA05: renaming the selected sample also renames the form source", () => {
    const result = renamedSample(screen(), "sample-1", "  North ")!;
    expect(result.state.samples[0]!.name).toBe("North");
    expect(result.source?.name).toBe("North");
  });

  it("CA05: renaming another sample leaves the form source alone", () => {
    expect(renamedSample(screen(), "sample-2", "South")!.source).toBeNull();
  });

  it.each([{ averageMode: true }, { formDetached: true }])("CA05: no source while the form shows no sample (%j)", (flags) => {
    expect(renamedSample(screen(flags), "sample-1", "North")!.source).toBeNull();
  });

  it("CA05: an empty name is refused", () => {
    expect(renamedSample(screen(), "sample-1", "   ")).toBeNull();
    expect(renamedSample(screen({ state: null }), "sample-1", "x")).toBeNull();
  });

  it("CA12: the source of a plot made incomplete by the edits carries no position", () => {
    const values = { ...complete, phosphorus: "" };
    expect(renamedSample(screen({ state: manual, values }), "sample-1", "North")!.source?.location).toBeNull();
  });
});

describe("liveSourceSample", () => {
  const live = (values = complete, overrides = {}) => liveSourceSample(screen({ state: manual, values, ...overrides }));

  it("CA12: an edit leaving a manual plot incomplete takes its position out of the source", () => {
    expect(live({ ...complete, phosphorus: "" })?.location).toBeNull();
  });

  it("CA12: completing it again brings the position back", () => {
    expect(live()?.location).toEqual(point);
  });

  it("changes nothing for a sample without position, or a form showing no sample", () => {
    expect(liveSourceSample(screen())).toBeNull();
    expect(liveSourceSample(screen({ state: null }))).toBeNull();
    expect(live(complete, { averageMode: true })).toBeNull();
    expect(live(complete, { formDetached: true })).toBeNull();
    expect(liveSourceSample(screen({ state: selectSample(base, "sample-2") }))).toBeNull();
  });
});

describe("emptyFormValues", () => {
  it("CA10: an empty report keeping the screen's V% target", () => {
    expect(emptyFormValues("70")).toEqual({ ...initialAnalysisValues(), targetBaseSaturation: "70" });
  });
});

describe("replaceDescription", () => {
  const texts = ptBR.csvImport.samples.replaceConfirm;

  it("does not say it cannot be undone when the current sampling stays saved", () => {
    expect(replaceDescription(true)).toBe(texts.savedDescription);
    expect(texts.savedDescription).not.toContain("não pode ser desfeita");
    expect(replaceDescription(false)).toBe(texts.description);
  });
});

describe("newSamplingMessage", () => {
  const texts = ptBR.csvImport.samples;

  it('says "still saved" only when the previous sampling really is', () => {
    expect(newSamplingMessage(true)).toBe(texts.newSamplingStartedSaved);
    expect(newSamplingMessage(false)).toBe(texts.newSamplingStarted);
    expect(texts.newSamplingStarted).not.toBe(texts.newSamplingStartedSaved);
  });
});
