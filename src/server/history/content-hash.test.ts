import { describe, expect, it } from "vitest";
import { contentHash } from "./content-hash";
import { historyEntry, rawConfig, rawInput, rawOverrides } from "./testing/fixtures";

const base = contentHash(historyEntry());
const hashWithInput = (changes: Record<string, unknown>) =>
  contentHash(historyEntry({ input: { ...rawInput, ...changes } }));
const hashWithConfig = (changes: Partial<typeof rawConfig>) =>
  contentHash(historyEntry({ config: { ...rawConfig, ...changes } }));

describe("contentHash", () => {
  it("is a sha256 hex digest, stable for the same entry", () => {
    expect(base).toMatch(/^[0-9a-f]{64}$/);
    expect(contentHash(historyEntry())).toBe(base);
  });

  it("CA11: ignores the plot position", () => {
    expect(contentHash({ ...historyEntry(), location: { lng: -51.2, lat: -23.4 } })).toBe(base);
  });

  it("CA11: treats '4,0' and '4' as the same value", () => {
    expect(hashWithInput({ phosphorus: "4,0" })).toBe(hashWithInput({ phosphorus: "4" }));
    expect(hashWithInput({ phosphorus: 4 })).toBe(hashWithInput({ phosphorus: " 4.00 " }));
  });

  it("CA11: tells an absent value from zero", () => {
    expect(hashWithInput({ siltPercent: "" })).not.toBe(hashWithInput({ siltPercent: "0" }));
  });

  it.each([
    ["a report value", () => hashWithInput({ carbon: "21" })],
    ["the potassium unit", () => hashWithInput({ potassiumUnit: "mg/dm3" })],
    ["the target base saturation", () => hashWithInput({ targetBaseSaturation: "60" })],
    ["a product parameter", () => hashWithConfig({ lime: { ...rawConfig.lime, prnt: "90" } })],
    ["a product id", () => hashWithConfig({ lime: { ...rawConfig.lime, productId: "calciticLime" } })],
    ["an absent target", () => hashWithConfig({ potassium: { ...rawConfig.potassium, targetCmolcDm3: "" } })],
    ["a bound", () => contentHash(historyEntry({ overrides: { ...rawOverrides, potassium: [0.05, 0.12, 0.21, 0.5] } }))],
    ["the default bounds", () => contentHash(historyEntry({ overrides: undefined }))],
    ["the sample label", () => contentHash(historyEntry({ sampleLabel: "Amostra 2" }))],
    ["no sample label", () => contentHash(historyEntry({ sampleLabel: undefined }))],
  ])("CA11: changes with %s", (_part, hash) => {
    expect(hash()).not.toBe(base);
  });

  it("CA11: ignores the product price, which is not saved", () => {
    expect(hashWithConfig({ lime: { ...rawConfig.lime, pricePerTon: "999" } })).toBe(base);
  });

  it("CA11: ignores the order of the customized rules", () => {
    const reversed = { potassium: rawOverrides.potassium, "ph-cacl2": rawOverrides["ph-cacl2"] };
    expect(contentHash(historyEntry({ overrides: reversed }))).toBe(base);
  });

  it("CA11: ignores blanks around the sample label", () => {
    expect(contentHash(historyEntry({ sampleLabel: "  Amostra 1 " }))).toBe(base);
    expect(contentHash(historyEntry({ sampleLabel: "  " }))).toBe(contentHash(historyEntry({ sampleLabel: null })));
  });
});
