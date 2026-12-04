import { ptBR } from "@/i18n/pt-BR";
import type { PlotLocation, Sample } from "./sample-types";

/**
 * Where the data on the form came from. It follows the form, not the sampling: corrections to a
 * loaded sample keep its source and so does discarding the sampling (the form keeps its values);
 * only clearing or replacing the form changes it.
 */
export type FormSource =
  | { kind: "manual" }
  | { kind: "sample"; name: string; location: PlotLocation | null }
  | { kind: "average" }
  | { kind: "saved"; label: string };

export const MANUAL_SOURCE: FormSource = { kind: "manual" };

export const AVERAGE_SOURCE: FormSource = { kind: "average" };

export function sampleSource(sample: Pick<Sample, "name" | "location">): FormSource {
  return { kind: "sample", name: sample.name, location: sample.location };
}

/** Source of a reopened analysis: its saved label goes unchanged to the next interpretation (CA11). */
export function savedSource(label: string | null): FormSource {
  return label === null ? MANUAL_SOURCE : { kind: "saved", label };
}

/** What happened to the form; turning the average off reloads the selected sample (`sampleLoaded`). */
export type FormSourceEvent =
  | { type: "sampleLoaded"; sample: Pick<Sample, "name" | "location"> }
  | { type: "averageShown" }
  | { type: "formCleared" }
  | { type: "samplingDiscarded" };

export function sourceAfter(current: FormSource, event: FormSourceEvent): FormSource {
  switch (event.type) {
    case "sampleLoaded":
      return sampleSource(event.sample);
    case "averageShown":
      return AVERAGE_SOURCE;
    case "formCleared":
      return MANUAL_SOURCE;
    case "samplingDiscarded":
      return current;
  }
}

/** Sample identification saved with the analysis (CA10, CA11); none for manual entry. */
export function sampleLabelOf(source: FormSource): string | undefined {
  if (source.kind === "sample") return source.name;
  if (source.kind === "saved") return source.label;
  if (source.kind === "average") return ptBR.csvImport.samples.average.historyLabel;
  return undefined;
}
