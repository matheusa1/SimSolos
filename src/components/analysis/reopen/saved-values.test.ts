import { describe, expect, it } from "vitest";
import { contentHash, parseHistoryEntry } from "@/server/history";
import { historyEntry, rawConfig, rawInput, rawOverrides } from "@/server/history/testing/fixtures";
import type { HistoryEntry, SavedAnalysisInput } from "@/server/history/types";
import { correctionConfigSchema } from "@/server/schemas/analysis";
import { toRawInput } from "../analysis-form-model";
import { toRawConfig } from "../correction-config-model";
import { savedConfigValues, savedFormValues } from "./saved-values";

/** What `loadSavedAnalysis` returns for a saved entry: no clay band and no product price. */
function savedParts(entry: HistoryEntry) {
  const input: SavedAnalysisInput & { clayBand?: unknown } = { ...entry.input };
  delete input.clayBand;
  const { lime, phosphorus, potassium } = correctionConfigSchema.parse(entry.config);
  delete lime.pricePerTon;
  delete phosphorus.pricePerTon;
  delete potassium.pricePerTon;
  return { input, config: { lime, phosphorus, potassium } };
}

/** Reopens a saved entry and submits the refilled form again, unchanged. */
function resubmitted(entry: HistoryEntry) {
  const saved = savedParts(entry);
  return parseHistoryEntry({
    input: toRawInput(savedFormValues(saved.input)),
    config: toRawConfig(savedConfigValues(saved.config)),
    overrides: entry.overrides,
    sampleLabel: entry.sampleLabel,
  });
}

describe("savedFormValues", () => {
  it("CA14: refills the report with pt-BR decimals and keeps absent values empty", () => {
    expect(savedFormValues(savedParts(historyEntry()).input)).toEqual({
      ...rawInput,
      phosphorus: "8",
      siltPercent: "",
      calciumPlusMagnesium: "",
    });
  });

  it("CA14: keeps zero, which is not an absent value", () => {
    const entry = historyEntry({ input: { ...rawInput, siltPercent: "0", aluminum: "0" } });
    const values = savedFormValues(savedParts(entry).input);
    expect([values.siltPercent, values.aluminum]).toEqual(["0", "0"]);
  });

  it("CA14: keeps the potassium unit and the V% target", () => {
    const entry = historyEntry({ input: { ...rawInput, potassium: "58,65", potassiumUnit: "mg/dm3", targetBaseSaturation: "62,5" } });
    const values = savedFormValues(savedParts(entry).input);
    expect([values.potassium, values.potassiumUnit, values.targetBaseSaturation]).toEqual(["58,65", "mg/dm3", "62,5"]);
  });
});

describe("savedConfigValues", () => {
  it("CA14: refills the correction settings, with empty absent targets", () => {
    expect(savedConfigValues(savedParts(historyEntry()).config)).toEqual({
      lime: { productId: "dolomiticLime", prnt: "85", caoPercent: "30", mgoPercent: "18" },
      phosphorus: { productId: "tripleSuperphosphate", p2o5Percent: "46", efficiencyPercent: "30", targetMgDm3: "" },
      potassium: { productId: "potassiumChloride", k2oPercent: "60", efficiencyPercent: "70", targetCmolcDm3: "0,3" },
    });
  });
});

describe("resubmitting a reopened analysis unchanged", () => {
  const precise = historyEntry({
    input: {
      ...rawInput,
      clayPercent: String(100 / 3),
      sandPercent: "12,345678901234",
      phosphorus: "0,00000012",
      carbon: String(0.1 + 0.2),
      potassium: "39,098300000001",
      potassiumUnit: "mg/dm3",
    },
    config: {
      ...rawConfig,
      lime: { ...rawConfig.lime, prnt: "87,123456789" },
      phosphorus: { ...rawConfig.phosphorus, targetMgDm3: "12,000000000000001" },
      potassium: { ...rawConfig.potassium, targetCmolcDm3: "" },
    },
    sampleLabel: "Talhão 3",
  });

  it.each([
    ["a typical analysis", historyEntry()],
    ["values with many decimals", precise],
    ["no customized bounds and no sample", historyEntry({ overrides: {}, sampleLabel: null })],
    ["customized bounds", historyEntry({ overrides: rawOverrides })],
  ])("CA11: %s keeps the same content hash", (_case, entry) => {
    const again = resubmitted(entry);
    expect(again).not.toBeNull();
    expect(contentHash(again!)).toBe(contentHash(entry));
  });
});
