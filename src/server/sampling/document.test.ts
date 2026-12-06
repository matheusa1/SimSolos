import { describe, expect, it } from "vitest";
import { MAX_SAMPLES, parseSamplingDocument } from "./document";

const PROPERTY_ID = "7c9e6679-7425-40de-944b-e07fc1f90ae7";
const INSIDE = { lng: 0.004, lat: 0.005 };

const sample = (overrides: Record<string, unknown> = {}) => ({
  clientId: "sample-0",
  name: "Amostra 1",
  status: "ok",
  origin: "csv",
  values: { clayPercent: "35" },
  calculated: [],
  location: null,
  ...overrides,
});

const raw = (overrides: Record<string, unknown> = {}) => ({
  name: "Talhão norte",
  propertyId: null,
  samples: [sample()],
  ...overrides,
});

const manyIds = (count: number) => Array.from({ length: count }, (_, i) => sample({ clientId: `s-${i}` }));

describe("parseSamplingDocument", () => {
  it("CA07: keeps the name, the link and every sample with its client id, origin and position", () => {
    const samples = [sample({ location: INSIDE }), sample({ clientId: "manual-1", origin: "manual", status: "incomplete", values: {} })];
    expect(parseSamplingDocument(raw({ name: " Talhão norte ", propertyId: PROPERTY_ID, samples }))).toEqual({
      name: "Talhão norte",
      propertyId: PROPERTY_ID,
      samples: [
        { clientId: "sample-0", name: "Amostra 1", status: "ok", origin: "csv", values: { clayPercent: "35" }, calculated: [], location: INSIDE },
        { clientId: "manual-1", name: "Amostra 1", status: "incomplete", origin: "manual", values: {}, calculated: [], location: null },
      ],
    });
  });

  it("CA08: accepts a name as long as the migrated file names (255 chars)", () => {
    expect(parseSamplingDocument(raw({ name: "n".repeat(255) }))?.name).toHaveLength(255);
  });

  it("accepts a client id as long as the migrated ones (a uuid) and a manual one", () => {
    const uuid = "0b8f7a52-3c1e-4d7a-9a55-2f6f0c1d9e10";
    const manual = `manual-${uuid}`;
    const samples = [sample({ clientId: uuid }), sample({ clientId: manual, origin: "manual" })];
    expect(parseSamplingDocument(raw({ samples }))?.samples.map((s) => s.clientId)).toEqual([uuid, manual]);
  });

  it("CA07: accepts as many samples as the cap", () => {
    expect(parseSamplingDocument(raw({ samples: manyIds(MAX_SAMPLES) }))?.samples).toHaveLength(MAX_SAMPLES);
  });

  it("CA07: a CSV sample keeps its position even when incomplete", () => {
    const samples = [sample({ status: "error", location: INSIDE })];
    expect(parseSamplingDocument(raw({ propertyId: PROPERTY_ID, samples }))?.samples[0]?.location).toEqual(INSIDE);
  });

  it("CA07: a complete manual sample may have a position", () => {
    const samples = [sample({ origin: "manual", location: INSIDE })];
    expect(parseSamplingDocument(raw({ propertyId: PROPERTY_ID, samples }))?.samples[0]?.location).toEqual(INSIDE);
  });

  it.each([
    ["an empty name", raw({ name: "" })],
    ["a blank name", raw({ name: "   " })],
    ["a missing name", raw({ name: undefined })],
    ["a name over 255 chars", raw({ name: "n".repeat(256) })],
    ["no samples", raw({ samples: [] })],
    ["more samples than the cap", raw({ samples: manyIds(MAX_SAMPLES + 1) })],
    ["a missing client id", raw({ samples: [sample({ clientId: undefined })] })],
    ["an empty client id", raw({ samples: [sample({ clientId: "" })] })],
    ["a client id over 64 chars", raw({ samples: [sample({ clientId: "c".repeat(65) })] })],
    ["two samples with the same client id", raw({ samples: [sample(), sample()] })],
    ["an unknown origin", raw({ samples: [sample({ origin: "pdf" })] })],
    ["an incomplete manual sample with a position", raw({ propertyId: PROPERTY_ID, samples: [sample({ origin: "manual", status: "incomplete", location: INSIDE })] })],
    ["a manual sample with errors and a position", raw({ propertyId: PROPERTY_ID, samples: [sample({ origin: "manual", status: "error", location: INSIDE })] })],
    ["a position without a linked property", raw({ samples: [sample({ location: INSIDE })] })],
    ["an invalid position", raw({ propertyId: PROPERTY_ID, samples: [sample({ location: { lng: 0, lat: 200 } })] })],
    ["a non-string property id", raw({ propertyId: 42 })],
    ["an empty sample name", raw({ samples: [sample({ name: " " })] })],
    ["an absurd value", raw({ samples: [sample({ values: { clayPercent: "1".repeat(10_000) } })] })],
    ["a non-object", "document"],
  ])("CA07: refuses %s", (_case, input) => {
    expect(parseSamplingDocument(input)).toBeNull();
  });
});
