import { describe, expect, it } from "vitest";
import { parseSamplingDocument } from "@/server/sampling/document";
import { parseSamplingEntry } from "@/server/sampling/entry";
import { makeSample, makeState } from "./sampling-fixtures";
import { toSamplingDocument, toSamplingEntry } from "./sampling-payload";

const linked = { id: "prop-1", name: "Farm" };
const csvSource = { name: "a.csv", fileName: "a.csv" };
const state = makeState([
  makeSample(1, { location: { lng: -47, lat: -22 }, calculated: ["carbon"] }),
  makeSample(2, { status: "error", values: { ...makeSample(2).values, phosphorus: "abc,1" } }),
])!;

describe("toSamplingEntry", () => {
  it("CA07: keeps one entry per sample in order, with values as typed, client id and origin", () => {
    const entry = toSamplingEntry(state, linked, csvSource);
    expect(entry).toMatchObject({ name: "a.csv", fileName: "a.csv", propertyId: "prop-1" });
    expect(entry.samples.map((s) => [s.clientId, s.name, s.origin])).toEqual([
      ["sample-1", "Plot 1", "csv"],
      ["sample-2", "Plot 2", "csv"],
    ]);
    expect(entry.samples[0]).toMatchObject({ status: "ok", calculated: ["carbon"], location: { lng: -47, lat: -22 } });
    expect(entry.samples[1]?.values.phosphorus).toBe("abc,1");
    expect(entry.samples[1]?.status).toBe("error");
  });

  it("CA07: a manual sampling is saved with its name, no file and its incomplete samples", () => {
    const manual = makeState([makeSample(1, { id: "manual-1", origin: "manual", status: "incomplete" })])!;
    const entry = toSamplingEntry(manual, null, { name: "Amostragem", fileName: null });
    expect(entry).toMatchObject({ name: "Amostragem", fileName: null, samples: [{ clientId: "manual-1", origin: "manual", status: "incomplete" }] });
    expect(parseSamplingEntry(entry)).not.toBeNull();
  });

  it("gives each sampling its own key", () => {
    const first = toSamplingEntry(state, linked, csvSource).clientKey;
    expect(first).toMatch(/^[0-9a-f-]{36}$/);
    expect(toSamplingEntry(state, linked, csvSource).clientKey).not.toBe(first);
  });

  it("CA05: without a link every location is null", () => {
    const entry = toSamplingEntry(state, null, csvSource);
    expect(entry.propertyId).toBeNull();
    expect(entry.samples.map((s) => s.location)).toEqual([null, null]);
  });
});

describe("toSamplingEntry with long cells", () => {
  it("cuts a name and a value at the server limit, so the sampling is still saved", () => {
    const long = "a".repeat(501);
    const sample = makeSample(1, { name: long, values: { ...makeSample(1).values, phosphorus: long } });
    const entry = toSamplingEntry(makeState([sample])!, null, csvSource);
    expect(entry.samples[0]?.name).toHaveLength(500);
    expect(entry.samples[0]?.values.phosphorus).toHaveLength(500);
    expect(parseSamplingEntry(entry)).not.toBeNull();
  });

  it("never leaves half of a surrogate pair at the cut", () => {
    const sample = makeSample(1, { name: `${"a".repeat(498)}\u{1F331}bb` });
    expect(toSamplingEntry(makeState([sample])!, null, csvSource).samples[0]?.name).toBe(`${"a".repeat(498)}…`);
  });
});

describe("toSamplingDocument", () => {
  it("CA07: carries the whole sampling: name, link, samples and positions in order", () => {
    const document = toSamplingDocument(state, linked, "Talhão norte");
    expect(document).toMatchObject({ name: "Talhão norte", propertyId: "prop-1" });
    expect(document.samples.map((s) => [s.clientId, s.location])).toEqual([
      ["sample-1", { lng: -47, lat: -22 }],
      ["sample-2", null],
    ]);
    expect(parseSamplingDocument(document)).not.toBeNull();
  });

  it("drops locations without a link", () => {
    expect(toSamplingDocument(state, null, "x").samples.map((s) => s.location)).toEqual([null, null]);
  });

  it("CA07: an incomplete manual sample never carries a position", () => {
    const manual = makeState([makeSample(1, { id: "manual-1", origin: "manual", status: "incomplete", location: { lng: -47, lat: -22 } })])!;
    expect(toSamplingDocument(manual, linked, "x").samples[0]?.location).toBeNull();
  });

  it("CA08: cuts a long sampling name at the server limit", () => {
    const document = toSamplingDocument(state, null, "n".repeat(300));
    expect(document.name).toHaveLength(255);
    expect(parseSamplingDocument(document)).not.toBeNull();
  });
});
