import { describe, expect, it } from "vitest";
import { applySavedMapping } from "./saved-mappings-apply";
import type { SavedMapping } from "./saved-mappings";

const saved: SavedMapping = {
  name: "Lab",
  mapping: {
    delimiter: ";",
    columns: {
      identification: { header: "Amostra", unit: "none" },
      clayPercent: { header: "Argila", unit: "g/kg" },
      sandPercent: { header: "Argila", unit: "percent" },
      phosphorus: { header: "P", unit: "mg/dm3" },
    },
  },
};

describe("applySavedMapping", () => {
  it("CA13: keeps every column when all headers exist", () => {
    const result = applySavedMapping(saved, ["P", "Argila", "Amostra"]);
    expect(result.mapping).toEqual(saved.mapping);
    expect(result.missingHeaders).toEqual([]);
  });

  it("CA13: absent headers become 'do not inform' and are reported once, in element order", () => {
    const result = applySavedMapping(saved, ["Amostra"]);
    expect(result.mapping).toEqual({
      delimiter: ";",
      columns: { identification: { header: "Amostra", unit: "none" } },
    });
    expect(result.missingHeaders).toEqual(["Argila", "P"]);
  });
});
