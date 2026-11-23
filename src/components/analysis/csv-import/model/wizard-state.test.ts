import { describe, expect, it } from "vitest";
import { encodeUtf8 } from "./csv-fixtures";
import { readCsvFile } from "./csv-index";
import { applySaved, changeDelimiter, loadFile, setElementColumn, setElementUnit } from "./wizard-state";
import { canImport, derivedElements, importSummary, missingInfo } from "./wizard-state-derived";
import { canGoNext, goBack, goNext } from "./wizard-state-nav";
import { initialWizardState } from "./wizard-state-types";
import { FILE_A, FILE_E, stateWith } from "./wizard-test-helpers";

describe("wizard state", () => {
  it("CT05: happy path goes file -> columns -> finish with 3 samples and 0 pending", () => {
    let state = stateWith(FILE_A);
    expect(state.step).toBe("file");
    expect(canGoNext(state)).toBe(true);
    state = goNext(goNext(state));
    expect(state.step).toBe("finish");
    expect(importSummary(state)).toEqual({ total: 3, pending: 0 });
    expect(canImport(state)).toBe(true);
    expect(canGoNext(state)).toBe(false);
  });

  it("CT04/CA04: a file error blocks advancing", () => {
    const result = readCsvFile({ fileName: "a.txt", bytes: encodeUtf8(FILE_A) });
    const state = loadFile(initialWizardState(), "a.txt", result);
    expect(state.fileError).toBe("not-csv");
    expect(state.file).toBeNull();
    expect(canGoNext(state)).toBe(false);
    expect(goNext(state).step).toBe("file");
  });

  it("a valid file clears a previous error", () => {
    const bad = loadFile(initialWizardState(), "a.txt", { ok: false, error: "empty" });
    const good = loadFile(bad, "a.csv", readCsvFile({ fileName: "a.csv", bytes: encodeUtf8(FILE_A) }));
    expect(good.fileError).toBeNull();
  });

  it("CT03: changing the delimiter rebuilds the table and the suggestion", () => {
    const adjusted = setElementColumn(stateWith(FILE_A), "clayPercent", null);
    const changed = changeDelimiter(adjusted, ",");
    expect(changed.file?.table.headers).toHaveLength(1);
    expect(changed.mapping?.delimiter).toBe(",");
    const back = changeDelimiter(changed, ";");
    expect(back.file?.table.headers).toHaveLength(10);
    expect(back.mapping?.columns.clayPercent?.header).toBe("Argila");
  });

  it("CT09/CA09: missing aluminum is listed, advancing is allowed and samples are pending", () => {
    const loaded = stateWith(FILE_E);
    expect(missingInfo(loaded)).toContain("aluminum");
    const state = goNext(goNext(loaded));
    expect(state.step).toBe("finish");
    expect(importSummary(state)).toEqual({ total: 3, pending: 3 });
  });

  it("CA09: no usable sample blocks advancing from columns", () => {
    const state = goNext(stateWith(FILE_A));
    const file = state.file && { ...state.file, table: { headers: ["Ponto"], rows: [] } };
    expect(canGoNext({ ...state, file })).toBe(false);
    expect(goNext({ ...state, file }).step).toBe("columns");
  });

  it("going back and forward keeps file and mapping", () => {
    let state = setElementColumn(goNext(stateWith(FILE_A)), "phosphorus", null);
    state = goBack(goBack(goNext(state)));
    expect(state.step).toBe("file");
    expect(state.file?.name).toBe("a.csv");
    state = goNext(state);
    expect(state.step).toBe("columns");
    expect(state.mapping?.columns.phosphorus).toBeUndefined();
  });

  it("CT12: applying a saved mapping with an absent header fills missingHeaders", () => {
    const columns = {
      aluminum: { header: "Al", unit: "cmolc/dm3" as const },
      clayPercent: { header: "Argila", unit: "percent" as const },
    };
    const applied = applySaved(stateWith(FILE_E), { name: "Lab", mapping: { delimiter: ";", columns } });
    expect(applied.missingHeaders).toEqual(["Al"]);
    expect(applied.mapping?.columns.clayPercent?.header).toBe("Argila");
    expect(applied.mapping?.columns.aluminum).toBeUndefined();
  });

  it("setElementUnit changes the unit of a mapped element", () => {
    const state = setElementUnit(stateWith(FILE_A), "calcium", "mmolc/dm3");
    expect(state.mapping?.columns.calcium?.unit).toBe("mmolc/dm3");
  });

  it("derivedElements lists carbon and Ca+Mg for A.csv", () => {
    const derived = derivedElements(stateWith(FILE_A));
    expect(derived).toContain("carbon");
    expect(derived).toContain("calciumPlusMagnesium");
    expect(derived).not.toContain("calcium");
  });
});
