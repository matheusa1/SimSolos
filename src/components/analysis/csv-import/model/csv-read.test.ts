import { describe, expect, it } from "vitest";
import { MAX_DATA_ROWS, MAX_FILE_BYTES, readCsvFile } from "./csv-read";
import { encodeLatin1, encodeUtf8, SAMPLE_COMMA, SAMPLE_SEMICOLON } from "./csv-fixtures";

const read = (fileName: string, text: string) => readCsvFile({ fileName, bytes: encodeUtf8(text) });

describe("readCsvFile", () => {
  it("CA02: reads the semicolon sample", () => {
    const result = read("a.csv", SAMPLE_SEMICOLON);
    expect(result).toMatchObject({ ok: true, delimiter: ";" });
    if (result.ok) expect(result.table.rows).toHaveLength(3);
  });

  it("CA03: reads the comma sample", () => {
    expect(read("B.CSV", SAMPLE_COMMA)).toMatchObject({ ok: true, delimiter: "," });
  });

  it("CA21: decodes ISO-8859-1 headers and ignores BOM", () => {
    const latin = readCsvFile({ fileName: "x.csv", bytes: encodeLatin1("Fósforo;Alumínio\n1;2") });
    expect(latin.ok && latin.table.headers).toEqual(["Fósforo", "Alumínio"]);
    const bom = read("x.csv", "﻿Ponto;Argila\nP1;40");
    expect(bom.ok && bom.table.headers[0]).toBe("Ponto");
  });

  it("CA04: rejects a non-csv extension", () => {
    expect(read("a.txt", SAMPLE_SEMICOLON)).toEqual({ ok: false, error: "not-csv" });
  });

  it("CA04: rejects binary content", () => {
    const bytes = Uint8Array.from([0x50, 0x4b, 0x00, 0x03]);
    expect(readCsvFile({ fileName: "a.csv", bytes })).toEqual({ ok: false, error: "not-csv" });
  });

  it("CA04: rejects empty and whitespace-only files", () => {
    expect(read("a.csv", "")).toEqual({ ok: false, error: "empty" });
    expect(read("a.csv", " \n\t ")).toEqual({ ok: false, error: "empty" });
  });

  it("CA04: rejects header-only files, even with blank lines", () => {
    expect(read("a.csv", "a;b")).toEqual({ ok: false, error: "no-data-rows" });
    expect(read("a.csv", "a;b\n\n ;\n")).toEqual({ ok: false, error: "no-data-rows" });
  });

  it("CA04: rejects files over the size limit before anything else", () => {
    const bytes = new Uint8Array(MAX_FILE_BYTES + 1);
    expect(readCsvFile({ fileName: "a.txt", bytes })).toEqual({ ok: false, error: "too-large" });
  });

  it("CA04: rejects too many data rows but accepts the limit", () => {
    const body = (n: number) => "a;b\n" + Array.from({ length: n }, () => "1;2").join("\n");
    expect(read("a.csv", body(MAX_DATA_ROWS))).toMatchObject({ ok: true });
    expect(read("a.csv", body(MAX_DATA_ROWS + 1))).toEqual({ ok: false, error: "too-many-rows" });
  });
});
