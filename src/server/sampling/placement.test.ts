import { describe, expect, it } from "vitest";
import { MAX_SAMPLES } from "./entry";
import { parsePlacement } from "./placement";

describe("parsePlacement", () => {
  const propertyId = "00000000-0000-4000-8000-000000000000";

  it("CA02: keeps the link and the positions, absent ones as null", () => {
    expect(parsePlacement({ propertyId, locations: [{ lng: 0.004, lat: 0.005 }, null, undefined] })).toEqual({
      propertyId,
      locations: [{ lng: 0.004, lat: 0.005 }, null, null],
    });
    expect(parsePlacement({ propertyId: null, locations: [] })).toEqual({ propertyId: null, locations: [] });
  });

  it("CA02: an absent property id is no link, as when saving a sampling", () => {
    expect(parsePlacement({ locations: [null] })).toEqual({ propertyId: null, locations: [null] });
  });

  it("CA02: accepts as many positions as the samples cap", () => {
    expect(parsePlacement({ propertyId, locations: Array.from({ length: MAX_SAMPLES }, () => null) })?.locations).toHaveLength(MAX_SAMPLES);
  });

  it.each([
    { lng: 181, lat: 0 },
    { lng: 0, lat: -91 },
    { lng: Number.NaN, lat: 0 },
    { lng: "0", lat: 0 },
    { lng: 0 },
  ])("CA03: rejects the invalid position %j", (location) => {
    expect(parsePlacement({ propertyId, locations: [{ lng: 0.004, lat: 0.005 }, location] })).toBeNull();
  });

  it("CA03: rejects more positions than the samples cap", () => {
    expect(parsePlacement({ propertyId, locations: Array.from({ length: MAX_SAMPLES + 1 }, () => null) })).toBeNull();
  });

  it.each([42, true, { id: propertyId }, ["x"]])("CA03: rejects the property id of the wrong type %j", (wrong) => {
    expect(parsePlacement({ propertyId: wrong, locations: [] })).toBeNull();
  });

  it.each([undefined, null, "placement", { propertyId }, { propertyId, locations: "none" }])("rejects the malformed placement %#", (raw) => {
    expect(parsePlacement(raw)).toBeNull();
  });
});
