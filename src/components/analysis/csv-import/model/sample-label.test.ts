import { describe, expect, it } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import { AVERAGE_SOURCE, MANUAL_SOURCE, sampleLabelOf, sampleSource, savedSource, sourceAfter, type FormSource } from "./sample-label";

describe("sample label of the form", () => {
  it("CA10: identifies a form loaded from a CSV sample by the sample name", () => {
    expect(sampleLabelOf(sampleSource({ name: "Talhão 3", location: null }))).toBe("Talhão 3");
  });

  it("CA10: identifies the samples average by a fixed label", () => {
    expect(sampleLabelOf(AVERAGE_SOURCE)).toBe(ptBR.csvImport.samples.average.historyLabel);
    expect(ptBR.csvImport.samples.average.historyLabel).toBe("Média das amostras");
  });

  it("CA10: sends no label for manual entry", () => {
    expect(sampleLabelOf(MANUAL_SOURCE)).toBeUndefined();
  });

  it("CA11: a reopened analysis keeps its saved label, whatever it is", () => {
    expect(sampleLabelOf(savedSource("Talhão 3"))).toBe("Talhão 3");
    expect(sampleLabelOf(savedSource("Média das amostras"))).toBe("Média das amostras");
  });

  it("CA11: a reopened analysis without a label counts as manual entry", () => {
    expect(savedSource(null)).toEqual(MANUAL_SOURCE);
  });

  describe("source transitions", () => {
    const talhao = sampleSource({ name: "Talhão 3", location: null });
    const sources: Array<[string, FormSource]> = [["manual", MANUAL_SOURCE], ["sample", talhao], ["average", AVERAGE_SOURCE], ["reopened", savedSource("Salva")]];

    it.each(sources)("CA10: loading a sample from %s identifies the form by that sample", (_from, current) => {
      expect(sourceAfter(current, { type: "sampleLoaded", sample: { name: "Amostra 2", location: null } })).toEqual(sampleSource({ name: "Amostra 2", location: null }));
    });

    it.each(sources)("CA10: turning the average on from %s identifies the form as the average", (_from, current) => {
      expect(sourceAfter(current, { type: "averageShown" })).toEqual(AVERAGE_SOURCE);
    });

    it("CA10: turning the average off goes back to the reloaded sample", () => {
      const back = sourceAfter(AVERAGE_SOURCE, { type: "sampleLoaded", sample: { name: "Talhão 3", location: null } });
      expect(sampleLabelOf(back)).toBe("Talhão 3");
    });

    it.each(sources)("CA10: clearing the form from %s leaves no sample label", (_from, current) => {
      expect(sampleLabelOf(sourceAfter(current, { type: "formCleared" }))).toBeUndefined();
    });

    it.each(sources)("CA11: discarding the sampling keeps the %s source, as the form keeps its values", (_from, current) => {
      expect(sourceAfter(current, { type: "samplingDiscarded" })).toEqual(current);
    });
  });
});
