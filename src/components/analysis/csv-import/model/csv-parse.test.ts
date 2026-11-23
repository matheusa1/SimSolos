import { describe, expect, it } from "vitest";
import { parseCsv } from "./csv-parse";

describe("parseCsv", () => {
  it("splits rows and cells handling CRLF and LF", () => {
    expect(parseCsv("a;b\r\n1;2\n3;4", ";")).toEqual([["a", "b"], ["1", "2"], ["3", "4"]]);
  });

  it("keeps the delimiter inside quoted fields", () => {
    expect(parseCsv('a,b\n"1,5",2', ",")).toEqual([["a", "b"], ["1,5", "2"]]);
  });

  it("unescapes doubled quotes and keeps newlines inside quotes", () => {
    expect(parseCsv('a;b\n"say ""hi""";"l1\nl2"', ";")).toEqual([["a", "b"], ['say "hi"', "l1\nl2"]]);
  });

  it("drops fully blank rows and trims cells", () => {
    expect(parseCsv("a;b\n\n ; \n 1 ; 2 \n", ";")).toEqual([["a", "b"], ["1", "2"]]);
  });

  it("keeps empty cells in the middle of a row", () => {
    expect(parseCsv("a;b;c\n1;;3", ";")).toEqual([["a", "b", "c"], ["1", "", "3"]]);
  });
});
