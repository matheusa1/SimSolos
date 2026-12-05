import { describe, expect, it } from "vitest";
import { initialAnalysisValues, type AnalysisFormValues } from "@/components/analysis/analysis-form-model";
import { openSession, trayItems, dropAt, finishLoad } from "../plot/model/plot-session";
import { confirmPlotDraft, openPlotDraft } from "./plot-draft";
import { isPlottable } from "./plot-eligibility";
import { placeSample, plotProgress } from "./plot-locations";
import type { Sample } from "./sample-types";
import { makeSample } from "./sampling-fixtures";
import { createSamplesState, updateSelectedValues } from "./samples-state";

const POINT = { lng: -47, lat: -22 };
const COMPLETE: AnalysisFormValues = {
  ...initialAnalysisValues(),
  clayPercent: "30", phosphorus: "5", carbon: "12", phCaCl2: "5", aluminum: "0.1",
  potentialAcidity: "4", calcium: "2", magnesium: "1", potassium: "0.2",
};
const manual = (n: number, extra: Partial<Sample> = {}) => makeSample(n, { origin: "manual", ...extra });
const mixed = createSamplesState([
  manual(1, { status: "incomplete" }),
  manual(2),
  makeSample(3, { status: "error" }),
  manual(4, { status: "error" }),
])!;

describe("plot eligibility (CA12)", () => {
  it.each([
    ["manual", "ok", true],
    ["manual", "incomplete", false],
    ["manual", "error", false],
    ["csv", "ok", true],
    ["csv", "incomplete", true],
    ["csv", "error", true],
  ] as const)("CA12: a %s sample with status %s is eligible: %s", (origin, status, expected) => {
    expect(isPlottable({ origin, status })).toBe(expected);
  });

  it("CA12: the draft holds only eligible samples", () => {
    expect(Object.keys(openPlotDraft(mixed))).toEqual(["sample-2", "sample-3"]);
  });

  it("CA12: confirming never positions an ineligible sample", () => {
    const confirmed = confirmPlotDraft(mixed, { "sample-1": POINT, "sample-2": POINT });
    expect(confirmed.samples.map((sample) => sample.location)).toEqual([null, POINT, null, null]);
  });

  it("CA12: the tray and the session accept only eligible samples", () => {
    const ring: [number, number][] = [[-48, -23], [-46, -23], [-46, -21], [-48, -21], [-48, -23]];
    const session = finishLoad(openSession(mixed), { ok: true, ring });
    expect(trayItems(mixed, session).map((item) => item.id)).toEqual(["sample-2", "sample-3"]);
    expect(dropAt(session, "sample-1", [-47, -22])).toBe(session);
  });

  it("CA12: placing and progress consider only eligible samples", () => {
    const placed = placeSample(placeSample(mixed, "sample-1", POINT), "sample-2", POINT);
    expect(placed.samples[0]?.location).toBeNull();
    expect(plotProgress(placed)).toEqual({ placed: 1, pending: 1 });
  });
});

describe("position after an edit (CA12)", () => {
  const incomplete = { ...COMPLETE, clayPercent: "" };
  const edit = (sample: Sample, values: AnalysisFormValues) =>
    updateSelectedValues(createSamplesState([sample])!, values).samples[0];

  it("CA12: a manual sample that is no longer complete loses its position", () => {
    expect(edit(manual(1, { location: POINT }), incomplete)?.location).toBeNull();
  });

  it("keeps the position of a complete manual sample and of any CSV sample", () => {
    expect(edit(manual(1, { location: POINT }), COMPLETE)?.location).toEqual(POINT);
    expect(edit(makeSample(1, { location: POINT }), incomplete)?.location).toEqual(POINT);
  });
});
