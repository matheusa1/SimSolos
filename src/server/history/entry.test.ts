import { describe, expect, it } from "vitest";
import { parseHistoryEntry } from "./entry";
import { rawConfig, rawEntry, rawInput } from "./testing/fixtures";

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

  it.each([
    ["the report", { input: { ...rawInput, phosphorus: "x" } }],
    ["the correction config", { config: { ...rawConfig, lime: { ...rawConfig.lime, productId: "unknown" } } }],
    ["the bounds", { overrides: { potassium: [1] } }],
    ["the sample label", { sampleLabel: "a".repeat(201) }],
  ])("CA10: returns null when %s is invalid", (_part, changes) => {
    expect(parseHistoryEntry({ ...rawEntry, ...changes })).toBeNull();
  });
});
