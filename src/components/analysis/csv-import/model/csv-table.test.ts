import { describe, expect, it } from "vitest";
import { buildCsvTable } from "./csv-table";
import { SAMPLE_COMMA, SAMPLE_SEMICOLON } from "./csv-fixtures";

describe("buildCsvTable", () => {
  it("CA02: builds headers and data rows", () => {
    const table = buildCsvTable(SAMPLE_SEMICOLON, ";");
    expect(table.headers).toHaveLength(10);
    expect(table.rows).toHaveLength(3);
    expect(table.rows[0]?.[2]).toBe("12,5");
  });

  it("builds the comma sample", () => {
    const table = buildCsvTable(SAMPLE_COMMA, ",");
    expect(table.headers).toHaveLength(11);
    expect(table.rows).toHaveLength(1);
  });

  it("CA03: a manual wrong delimiter collapses everything into one column", () => {
    const table = buildCsvTable(SAMPLE_SEMICOLON, ",");
    expect(table.headers).toHaveLength(1);
    expect(table.rows).toHaveLength(3);
    expect(table.rows.every((row) => row.length === 1)).toBe(true);
  });

  it("pads short rows and trims long rows to the header width", () => {
    const table = buildCsvTable("a;b;c\n1;2\n1;2;3;4", ";");
    expect(table.rows).toEqual([["1", "2", ""], ["1", "2", "3"]]);
  });

  it("returns an empty table for empty text", () => {
    expect(buildCsvTable("", ";")).toEqual({ headers: [], rows: [] });
  });
});
