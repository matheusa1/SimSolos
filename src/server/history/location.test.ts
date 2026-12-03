import { describe, expect, it } from "vitest";
import { parseLocation } from "./location";

describe("parseLocation", () => {
  it("CA09: accepts a point within the WGS 84 ranges", () => {
    expect(parseLocation({ lng: -51.2, lat: -23.4 })).toEqual({ ok: true, location: { lng: -51.2, lat: -23.4 } });
  });

  it.each([
    [-180, -90],
    [180, 90],
  ])("CA10: accepts the range limits (%s, %s)", (lng, lat) => {
    expect(parseLocation({ lng, lat })).toEqual({ ok: true, location: { lng, lat } });
  });

  it.each([undefined, null])("CA09: an absent position (%s) is no location", (raw) => {
    expect(parseLocation(raw)).toEqual({ ok: true, location: null });
  });

  it.each([
    ["latitude 91", { lng: 0, lat: 91 }],
    ["longitude -181", { lng: -181, lat: 0 }],
    ["text coordinates", { lng: "abc", lat: 0 }],
    ["numeric text", { lng: "10", lat: "20" }],
    ["NaN", { lng: Number.NaN, lat: 0 }],
    ["Infinity", { lng: 0, lat: Number.POSITIVE_INFINITY }],
    ["a missing latitude", { lng: 0 }],
    ["a non-object", "10,20"],
  ])("CA10: rejects %s", (_case, raw) => {
    expect(parseLocation(raw)).toEqual({ ok: false });
  });
});
