import { describe, expect, it } from "vitest";
import { convertedPreview, filePreview } from "./wizard-preview";
import { setElementUnit } from "./wizard-state";
import { FILE_A, stateWith } from "./wizard-test-helpers";

describe("wizard preview", () => {
  it("filePreview returns headers and the first rows raw", () => {
    const preview = filePreview(stateWith(FILE_A), 2);
    expect(preview.headers[0]).toBe("Ponto");
    expect(preview.rows).toHaveLength(2);
    expect(preview.rows[0]?.[7]).toBe("3,2");
  });

  it("filePreview is empty without a file", () => {
    expect(filePreview({ ...stateWith(FILE_A), file: null })).toEqual({ headers: [], rows: [] });
  });

  it("CT06: mmolc unit shows converted values (Ca 3,2 -> 0,32)", () => {
    const state = setElementUnit(stateWith(FILE_A), "calcium", "mmolc/dm3");
    expect(convertedPreview(state, "calcium")[0]).toEqual({ raw: "3,2", converted: "0,32" });
  });

  it("converted is null for invalid text and the list is empty for unmapped elements", () => {
    const state = stateWith("Ponto;Ca\nP1;abc");
    expect(convertedPreview(state, "calcium")).toEqual([{ raw: "abc", converted: null }]);
    expect(convertedPreview(state, "magnesium")).toEqual([]);
  });
});
