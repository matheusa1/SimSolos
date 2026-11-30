import { parseHistoryEntry, type RawHistoryEntry } from "../entry";
import type { HistoryEntry } from "../types";

/** Raw form values of a lab report, as typed (pt-BR decimals). Test-only. */
export const rawInput = {
  clayPercent: "35",
  sandPercent: "40,5",
  siltPercent: "",
  phosphorus: "8,0",
  carbon: "20",
  phCaCl2: "4,8",
  aluminum: "0,3",
  potentialAcidity: "5,2",
  calcium: "2,1",
  magnesium: "0,8",
  calciumPlusMagnesium: "",
  potassium: "0,15",
  potassiumUnit: "cmolc/dm3",
  targetBaseSaturation: "70",
};

export const rawConfig = {
  lime: { productId: "dolomiticLime", prnt: "85", caoPercent: "30", mgoPercent: "18", pricePerTon: "250" },
  phosphorus: { productId: "tripleSuperphosphate", p2o5Percent: "46", efficiencyPercent: "30", targetMgDm3: "" },
  potassium: { productId: "potassiumChloride", k2oPercent: "60", efficiencyPercent: "70", targetCmolcDm3: "0,3" },
};

export const rawOverrides = { "ph-cacl2": [4.2, 5, 5.5, 6], potassium: [0.05, 0.12, 0.21, 0.45] };

export const rawEntry: RawHistoryEntry = {
  input: rawInput,
  config: rawConfig,
  overrides: rawOverrides,
  sampleLabel: "Amostra 1",
};

/** A validated entry; `changes` replace whole parts of the raw entry. Test-only. */
export function historyEntry(changes: Partial<RawHistoryEntry> = {}): HistoryEntry {
  const entry = parseHistoryEntry({ ...rawEntry, ...changes });
  if (!entry) throw new Error("invalid history entry fixture");
  return entry;
}

/** Entry with one report field changed, to get a different content hash. Test-only. */
export function entryWithPhosphorus(phosphorus: number): HistoryEntry {
  return historyEntry({ input: { ...rawInput, phosphorus } });
}
