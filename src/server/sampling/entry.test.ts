import { describe, expect, it } from "vitest";
import { parseSamplingEntry } from "./entry";

const sample = (overrides: Record<string, unknown> = {}) => ({
  name: "Amostra 1",
  status: "ok",
  values: { clayPercent: "35" },
  calculated: [],
  location: null,
  ...overrides,
});

const raw = (overrides: Record<string, unknown> = {}) => ({
  fileName: "amostras.csv",
  propertyId: null,
  samples: [sample()],
  ...overrides,
});

describe("parseSamplingEntry", () => {
  it("CA01: keeps incomplete and invalid samples with the values as typed", () => {
    const samples = [sample(), sample({ name: "B", status: "incomplete", values: {} }), sample({ name: "C", status: "error", values: { phosphorus: "abc,1" } })];
    const entry = parseSamplingEntry(raw({ samples }));
    expect(entry?.samples.map((s) => [s.name, s.status, s.values])).toEqual([
      ["Amostra 1", "ok", { clayPercent: "35" }],
      ["B", "incomplete", {}],
      ["C", "error", { phosphorus: "abc,1" }],
    ]);
  });

  it("CA01: trims the file name and sample names, an empty file name is none", () => {
    expect(parseSamplingEntry(raw({ fileName: "  a.csv " }))?.fileName).toBe("a.csv");
    expect(parseSamplingEntry(raw({ fileName: "   " }))?.fileName).toBeNull();
    expect(parseSamplingEntry(raw({ fileName: undefined }))?.fileName).toBeNull();
    expect(parseSamplingEntry(raw({ samples: [sample({ name: " A1 " })] }))?.samples[0]?.name).toBe("A1");
  });

  it("CA01: accepts a linked property and positions", () => {
    const propertyId = "7c9e6679-7425-40de-944b-e07fc1f90ae7";
    const entry = parseSamplingEntry(raw({ propertyId, samples: [sample({ location: { lng: 0.004, lat: 0.005 }, calculated: ["sumOfBases"] })] }));
    expect(entry).toEqual({
      fileName: "amostras.csv",
      propertyId,
      samples: [{ name: "Amostra 1", status: "ok", values: { clayPercent: "35" }, calculated: ["sumOfBases"], location: { lng: 0.004, lat: 0.005 } }],
    });
  });

  it("CA03: refuses a position without a linked property", () => {
    expect(parseSamplingEntry(raw({ samples: [sample({ location: { lng: 0.004, lat: 0.005 } })] }))).toBeNull();
  });

  it.each([
    ["no samples", raw({ samples: [] })],
    ["501 samples", raw({ samples: Array.from({ length: 501 }, () => sample()) })],
    ["an unknown status", raw({ samples: [sample({ status: "done" })] })],
    ["a latitude of 200", raw({ propertyId: "7c9e6679-7425-40de-944b-e07fc1f90ae7", samples: [sample({ location: { lng: 0, lat: 200 } })] })],
    ["an empty sample name", raw({ samples: [sample({ name: "  " })] })],
    ["a sample name over 200 chars", raw({ samples: [sample({ name: "a".repeat(201) })] })],
    ["a file name over 255 chars", raw({ fileName: "a".repeat(256) })],
    ["a non-text value", raw({ samples: [sample({ values: { clayPercent: 35 } })] })],
    ["a field name over 64 chars", raw({ samples: [sample({ values: { ["f".repeat(65)]: "1" } })] })],
    ["a value over 64 chars", raw({ samples: [sample({ values: { clayPercent: "1".repeat(65) } })] })],
    ["more than 30 values", raw({ samples: [sample({ values: Object.fromEntries(Array.from({ length: 31 }, (_, i) => [`f${i}`, "1"])) })] })],
    ["more than 30 calculated fields", raw({ samples: [sample({ calculated: Array.from({ length: 31 }, (_, i) => `f${i}`) })] })],
    ["a non-string property id", raw({ propertyId: 42 })],
    ["a non-object", "samples"],
  ])("CA01: refuses %s", (_case, input) => {
    expect(parseSamplingEntry(input)).toBeNull();
  });
});
