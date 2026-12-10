import { describe, expect, it } from "vitest";
import { MAX_DATA_ROWS } from "@/components/analysis/csv-import/model/csv-read";
import { MAX_SAMPLES, parseSamplingEntry } from "./entry";

let nextId = 0;

const sample = (overrides: Record<string, unknown> = {}) => ({
  clientId: `sample-${nextId++}`,
  name: "Amostra 1",
  status: "ok",
  origin: "csv",
  values: { clayPercent: "35" },
  calculated: [],
  location: null,
  ...overrides,
});

const raw = (overrides: Record<string, unknown> = {}) => ({
  clientKey: "0b8f7a52-3c1e-4d7a-9a55-2f6f0c1d9e10",
  name: "amostras.csv",
  fileName: "amostras.csv",
  propertyId: null,
  samples: [sample()],
  ...overrides,
});

describe("parseSamplingEntry", () => {
  it("refuses a missing or malformed import key", () => {
    expect(parseSamplingEntry(raw({ clientKey: undefined }))).toBeNull();
    expect(parseSamplingEntry(raw({ clientKey: "abc" }))).toBeNull();
  });

  it("CA07: keeps incomplete and invalid samples with the values as typed", () => {
    const samples = [sample(), sample({ name: "B", status: "incomplete", values: {} }), sample({ name: "C", status: "error", values: { phosphorus: "abc,1" } })];
    const entry = parseSamplingEntry(raw({ samples }));
    expect(entry?.samples.map((s) => [s.name, s.status, s.values])).toEqual([
      ["Amostra 1", "ok", { clayPercent: "35" }],
      ["B", "incomplete", {}],
      ["C", "error", { phosphorus: "abc,1" }],
    ]);
  });

  it("CA07: trims the file name and sample names, an empty file name is none", () => {
    expect(parseSamplingEntry(raw({ fileName: "  a.csv " }))?.fileName).toBe("a.csv");
    expect(parseSamplingEntry(raw({ fileName: "   " }))?.fileName).toBeNull();
    expect(parseSamplingEntry(raw({ fileName: undefined }))?.fileName).toBeNull();
    expect(parseSamplingEntry(raw({ samples: [sample({ name: " A1 " })] }))?.samples[0]?.name).toBe("A1");
  });

  it("CA07: accepts a linked property and positions", () => {
    const propertyId = "7c9e6679-7425-40de-944b-e07fc1f90ae7";
    const entry = parseSamplingEntry(raw({ propertyId, samples: [sample({ clientId: "a1", location: { lng: 0.004, lat: 0.005 }, calculated: ["sumOfBases"] })] }));
    expect(entry).toEqual({
      clientKey: raw().clientKey,
      name: "amostras.csv",
      fileName: "amostras.csv",
      propertyId,
      samples: [
        { clientId: "a1", name: "Amostra 1", status: "ok", origin: "csv", values: { clayPercent: "35" }, calculated: ["sumOfBases"], location: { lng: 0.004, lat: 0.005 } },
      ],
    });
  });

  it("CA07: saves a manual sampling with a generic name and no file", () => {
    const entry = parseSamplingEntry(raw({ name: "Amostragem", fileName: null, samples: [sample({ origin: "manual", status: "incomplete", values: {} })] }));
    expect(entry).toMatchObject({ name: "Amostragem", fileName: null, samples: [{ origin: "manual", status: "incomplete" }] });
  });

  it("CA07: accepts as many samples as the CSV import allows", () => {
    const samples = Array.from({ length: MAX_DATA_ROWS }, () => sample());
    expect(parseSamplingEntry(raw({ samples }))?.samples).toHaveLength(MAX_DATA_ROWS);
  });

  it("CA07: accepts long raw cell texts and names kept from the CSV", () => {
    const entry = parseSamplingEntry(raw({ samples: [sample({ name: "n".repeat(300), values: { phosphorus: "x".repeat(300) } })] }));
    expect(entry?.samples[0]?.values.phosphorus).toHaveLength(300);
  });

  it("CA03: refuses a position without a linked property", () => {
    expect(parseSamplingEntry(raw({ samples: [sample({ location: { lng: 0.004, lat: 0.005 } })] }))).toBeNull();
  });

  it.each([
    ["no samples", raw({ samples: [] })],
    ["more samples than the CSV import allows", raw({ samples: Array.from({ length: MAX_DATA_ROWS + 1 }, () => sample()) })],
    ["an unknown status", raw({ samples: [sample({ status: "done" })] })],
    ["a latitude of 200", raw({ propertyId: "7c9e6679-7425-40de-944b-e07fc1f90ae7", samples: [sample({ location: { lng: 0, lat: 200 } })] })],
    ["an empty sample name", raw({ samples: [sample({ name: "  " })] })],
    ["an absurd sample name", raw({ samples: [sample({ name: "a".repeat(10_000) })] })],
    ["a file name over 255 chars", raw({ fileName: "a".repeat(256) })],
    ["a missing name", raw({ name: undefined })],
    ["a blank name", raw({ name: "  " })],
    ["two samples with the same client id", raw({ samples: [sample({ clientId: "x" }), sample({ clientId: "x" })] })],
    ["an incomplete manual sample with a position", raw({ propertyId: "7c9e6679-7425-40de-944b-e07fc1f90ae7", samples: [sample({ origin: "manual", status: "incomplete", location: { lng: 0.004, lat: 0.005 } })] })],
    ["a non-text value", raw({ samples: [sample({ values: { clayPercent: 35 } })] })],
    ["a field name over 64 chars", raw({ samples: [sample({ values: { ["f".repeat(65)]: "1" } })] })],
    ["an absurd value", raw({ samples: [sample({ values: { clayPercent: "1".repeat(10_000) } })] })],
    ["more than 30 values", raw({ samples: [sample({ values: Object.fromEntries(Array.from({ length: 31 }, (_, i) => [`f${i}`, "1"])) })] })],
    ["more than 30 calculated fields", raw({ samples: [sample({ calculated: Array.from({ length: 31 }, (_, i) => `f${i}`) })] })],
    ["a non-string property id", raw({ propertyId: 42 })],
    ["a non-object", "samples"],
  ])("CA07: refuses %s", (_case, input) => {
    expect(parseSamplingEntry(input)).toBeNull();
  });
});

describe("MAX_SAMPLES", () => {
  it("CA07: matches the CSV import row cap", () => {
    expect(MAX_SAMPLES).toBe(MAX_DATA_ROWS);
  });
});
