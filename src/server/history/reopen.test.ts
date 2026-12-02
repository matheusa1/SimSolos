import { describe, expect, it } from "vitest";
import { RULES_VERSION } from "@/reference-data/rules-version";
import { interpretAnalysis } from "@/server/analysis/interpret-analysis";
import { recalculateSaved } from "./reopen";
import { historyEntry, rawConfig, rawInput, rawOverrides } from "./testing/fixtures";

const { input, config, overrides } = historyEntry({ overrides: rawOverrides });
const saved = { input, config, overrides, rulesVersion: RULES_VERSION };

describe("recalculateSaved", () => {
  it("CA14: gives the same result as the original interpretation with the same bounds", () => {
    expect(recalculateSaved(saved).response).toEqual(interpretAnalysis(rawInput, rawConfig, rawOverrides));
  });

  it("CA15: compares the saved rules version with the current one", () => {
    expect(recalculateSaved(saved).rulesOutdated).toBe(false);
    expect(recalculateSaved({ ...saved, rulesVersion: "2025-01-01.1" }).rulesOutdated).toBe(true);
  });

  it("CA15: ignores saved bounds that no longer apply instead of failing", () => {
    const stale = { ...saved, overrides: { "removed-rule": [1], potassium: [0.5, 0.1] } };
    expect(recalculateSaved(stale).response).toEqual(interpretAnalysis(rawInput, rawConfig, {}));
  });
});
