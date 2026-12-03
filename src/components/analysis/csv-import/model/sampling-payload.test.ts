import { describe, expect, it } from "vitest";
import { makeSample, makeState } from "./sampling-fixtures";
import { toPlacement, toSamplingEntry } from "./sampling-payload";

const linked = { id: "prop-1", name: "Farm" };
const state = makeState([
  makeSample(1, { location: { lng: -47, lat: -22 }, calculated: ["carbon"] }),
  makeSample(2, { status: "error", values: { ...makeSample(2).values, phosphorus: "abc,1" } }),
])!;

describe("toSamplingEntry", () => {
  it("CA01: keeps one entry per sample in order, with values as typed", () => {
    const entry = toSamplingEntry(state, linked, "a.csv");
    expect(entry.fileName).toBe("a.csv");
    expect(entry.propertyId).toBe("prop-1");
    expect(entry.samples.map((s) => s.name)).toEqual(["Plot 1", "Plot 2"]);
    expect(entry.samples[0]).toMatchObject({ status: "ok", calculated: ["carbon"], location: { lng: -47, lat: -22 } });
    expect(entry.samples[1]?.values.phosphorus).toBe("abc,1");
    expect(entry.samples[1]?.status).toBe("error");
  });

  it("gives each import its own key", () => {
    const first = toSamplingEntry(state, linked, "a.csv").clientKey;
    expect(first).toMatch(/^[0-9a-f-]{36}$/);
    expect(toSamplingEntry(state, linked, "a.csv").clientKey).not.toBe(first);
  });

  it("CA05: without a link every location is null", () => {
    const entry = toSamplingEntry(state, null, null);
    expect(entry.propertyId).toBeNull();
    expect(entry.samples.map((s) => s.location)).toEqual([null, null]);
  });
});

describe("toPlacement", () => {
  it("aligns locations with the sample order", () => {
    expect(toPlacement(state, linked)).toEqual({ propertyId: "prop-1", locations: [{ lng: -47, lat: -22 }, null] });
  });

  it("drops locations without a link", () => {
    expect(toPlacement(state, null)).toEqual({ propertyId: null, locations: [null, null] });
  });
});
