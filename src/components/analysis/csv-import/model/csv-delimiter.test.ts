import { describe, expect, it } from "vitest";
import { detectDelimiter } from "./csv-delimiter";
import { SAMPLE_COMMA, SAMPLE_SEMICOLON } from "./csv-fixtures";

describe("detectDelimiter", () => {
  it("CA03: detects ';' even when comma is the decimal separator", () => {
    expect(detectDelimiter("Ponto;Argila;P\nP1;40;12,5")).toBe(";");
    expect(detectDelimiter(SAMPLE_SEMICOLON)).toBe(";");
  });

  it("CA03: detects ',' with dot decimals", () => {
    expect(detectDelimiter(SAMPLE_COMMA)).toBe(",");
  });

  it("detects ';' with a single data row like 1,5;2,3", () => {
    expect(detectDelimiter("a;b\n1,5;2,3")).toBe(";");
  });

  it("ignores delimiters inside quotes", () => {
    expect(detectDelimiter('a,b\n"x;y;z",2')).toBe(",");
  });

  it("prefers ';' on a tie and for single-column text", () => {
    expect(detectDelimiter("a;b,c\n1;2,3")).toBe(";");
    expect(detectDelimiter("only\nvalues")).toBe(";");
  });

  it("skips blank lines when sampling", () => {
    expect(detectDelimiter("a,b\n\n1,2\n\n3,4")).toBe(",");
  });
});
