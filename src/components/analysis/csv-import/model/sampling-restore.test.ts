import { describe, expect, it } from "vitest";
import type { SavedSampling } from "@/server/sampling/get-sampling";
import { parseCsvNumber } from "./csv-number";
import { makeSample, makeState } from "./sampling-fixtures";
import { toSamplingEntry } from "./sampling-payload";
import { restoreSampling } from "./sampling-restore";

const linked = { id: "prop-1", name: "Farm" };
const manual = { name: "Amostragem", fileName: null };

function saved(entry: ReturnType<typeof toSamplingEntry>, propertyName: string | null = "Farm"): SavedSampling {
  const now = new Date();
  return {
    id: "s1", name: entry.name, fileName: entry.fileName, propertyId: entry.propertyId, propertyName, createdAt: now, updatedAt: now,
    samples: entry.samples.map((sample, position) => ({ ...sample, position })),
  };
}

const original = makeState([
  makeSample(1, { location: { lng: -47, lat: -22 }, calculated: ["carbon"] }),
  makeSample(2, { status: "error", values: { ...makeSample(2).values, phosphorus: "abc,1" } }),
  makeSample(3, { status: "incomplete", values: { ...makeSample(3).values, clayPercent: "" } }),
])!;

describe("restoreSampling", () => {
  it("CA09: round trip reproduces ids, origin, values, status, calculated, locations and order", () => {
    const { state, linked: restored } = restoreSampling(saved(toSamplingEntry(original, linked, { name: "a.csv", fileName: "a.csv" })));
    expect(restored).toEqual(linked);
    expect(state!.samples).toEqual(original.samples);
    expect(state!.selectedId).toBe(state!.samples[0]!.id);
  });

  it("CA09: restores the sampling name", () => {
    expect(restoreSampling(saved(toSamplingEntry(original, linked, { name: "Talhão norte", fileName: "a.csv" }))).name).toBe("Talhão norte");
  });

  it("CA09: keeps the saved origin of each sample, whatever the file name", () => {
    const mixed = makeState([makeSample(1), makeSample(2, { id: "manual-2", origin: "manual" })])!;
    const restored = restoreSampling(saved(toSamplingEntry(mixed, null, { name: "a.csv", fileName: "a.csv" }))).state!;
    expect(restored.samples.map((s) => [s.id, s.origin])).toEqual([
      ["sample-1", "csv"],
      ["manual-2", "manual"],
    ]);
  });

  it("ignores unknown value keys, fills missing fields and drops invalid calculated names", () => {
    const data = saved(toSamplingEntry(original, linked, manual));
    data.samples[0] = { ...data.samples[0]!, values: { clayPercent: "20", future: "x" }, calculated: ["carbon", "bogus"] };
    const first = restoreSampling(data).state!.samples[0]!;
    expect(first.values.clayPercent).toBe("20");
    expect(first.values.phosphorus).toBe("");
    expect("future" in first.values).toBe(false);
    expect(first.calculated).toEqual(["carbon"]);
  });

  it("CA07: a deleted property gives no link and no positions", () => {
    const data = saved(toSamplingEntry(original, linked, manual), null);
    data.propertyId = null;
    data.samples = data.samples.map((s) => ({ ...s, location: null }));
    const result = restoreSampling(data);
    expect(result.linked).toBeNull();
    expect(result.state!.samples.every((s) => s.location === null)).toBe(true);
  });

  it("returns a null state for an empty list", () => {
    const data = saved(toSamplingEntry(original, null, manual));
    data.samples = [];
    expect(restoreSampling(data).state).toBeNull();
  });
});

describe("round trip of a cut cell", () => {
  it("keeps an invalid reading invalid, even when what is left looks like a number", () => {
    const reading = `6,8${" ".repeat(497)}check reading`;
    const state = makeState([makeSample(1, { status: "error", values: { ...makeSample(1).values, phosphorus: reading } })])!;
    expect(parseCsvNumber(reading)).toBeNull();
    const restored = restoreSampling(saved(toSamplingEntry(state, null, manual))).state!;
    expect(parseCsvNumber(restored.samples[0]!.values.phosphorus)).toBeNull();
  });
});
