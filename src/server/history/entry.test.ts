import { describe, expect, it } from "vitest";
import { interpretationRules, upperBoundsOf } from "@/reference-data";
import { contentHash } from "./content-hash";
import { parseHistoryEntry } from "./entry";
import { rawConfig, rawEntry, rawInput, rawOverrides } from "./testing/fixtures";

function phRule() {
  const rule = interpretationRules.find((candidate) => candidate.id === "ph-cacl2");
  if (!rule) throw new Error("ph-cacl2 rule not found");
  return rule;
}

describe("parseHistoryEntry", () => {
  it("CA10: keeps the validated values, not the typed text", () => {
    const entry = parseHistoryEntry(rawEntry);
    expect(entry?.input).toMatchObject({ phosphorus: 8, sandPercent: 40.5, siltPercent: undefined, potassium: 0.15 });
    expect(entry?.config.potassium.targetCmolcDm3).toBe(0.3);
    expect(entry?.overrides).toEqual(rawEntry.overrides);
    expect(entry?.sampleLabel).toBe("Amostra 1");
  });

  it("uses the default bounds and no label when they are absent", () => {
    const entry = parseHistoryEntry({ input: rawInput, config: rawConfig });
    expect([entry?.overrides, entry?.sampleLabel]).toEqual([{}, null]);
  });

  it("CA11: treats bounds equal to the default rule bounds as no customization", () => {
    const defaults = upperBoundsOf(phRule());
    const entry = parseHistoryEntry({ ...rawEntry, overrides: { "ph-cacl2": defaults } });
    const withoutOverrides = parseHistoryEntry({ ...rawEntry, overrides: {} });
    expect(entry?.overrides).toEqual({});
    expect(entry && contentHash(entry)).toBe(withoutOverrides && contentHash(withoutOverrides));
  });

  it("CA11: keeps the customized rules next to a rule left at its default bounds", () => {
    const overrides = { "ph-cacl2": upperBoundsOf(phRule()), potassium: rawOverrides.potassium };
    const entry = parseHistoryEntry({ ...rawEntry, overrides });
    expect(entry?.overrides).toEqual({ potassium: rawOverrides.potassium });
  });

  it.each([undefined, null])("CA16: links no property when the property id is %s", (propertyId) => {
    expect(parseHistoryEntry({ ...rawEntry, propertyId })?.propertyId).toBeNull();
  });

  it("CA16: keeps the property id as given, leaving the ownership check to the save", () => {
    const propertyId = crypto.randomUUID();
    expect(parseHistoryEntry({ ...rawEntry, propertyId })?.propertyId).toBe(propertyId);
  });

  it("CA16: the linked property is not part of the content hash", () => {
    const linked = parseHistoryEntry({ ...rawEntry, propertyId: crypto.randomUUID() });
    expect(linked && contentHash(linked)).toBe(contentHash(parseHistoryEntry(rawEntry)!));
  });

  it("CA09: keeps the sample plot position", () => {
    const location = { lng: 0.004, lat: 0.004 };
    expect(parseHistoryEntry({ ...rawEntry, location })?.location).toEqual(location);
  });

  it("CA09: an entry without a position has no location", () => {
    expect(parseHistoryEntry(rawEntry)?.location).toBeNull();
  });

  it("CA11: the position is not part of the content hash", () => {
    const located = parseHistoryEntry({ ...rawEntry, location: { lng: 0.004, lat: 0.004 } });
    expect(located && contentHash(located)).toBe(contentHash(parseHistoryEntry(rawEntry)!));
  });

  it.each([
    ["the property id", { propertyId: 42 }],
    ["the position", { location: { lng: "abc", lat: 0 } }],
    ["the report", { input: { ...rawInput, phosphorus: "x" } }],
    ["the correction config", { config: { ...rawConfig, lime: { ...rawConfig.lime, productId: "unknown" } } }],
    ["the bounds", { overrides: { potassium: [1] } }],
    ["the sample label", { sampleLabel: "a".repeat(201) }],
  ])("CA10: returns null when %s is invalid", (_part, changes) => {
    expect(parseHistoryEntry({ ...rawEntry, ...changes })).toBeNull();
  });
});
