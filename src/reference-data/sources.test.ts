import { describe, expect, it } from "vitest";
import { sources } from "./sources";

describe("sources", () => {
  it("should key every source by its own id", () => {
    for (const [key, source] of Object.entries(sources)) {
      expect(source.id).toBe(key);
    }
  });

  it("should provide a short citation and a longer ABNT citation for every source", () => {
    for (const source of Object.values(sources)) {
      expect(source.shortCitation.length).toBeGreaterThan(0);
      expect(source.citation.length).toBeGreaterThan(source.shortCitation.length);
    }
  });

  it("should include the reference works", () => {
    expect(Object.keys(sources).sort()).toEqual([
      "brasil-lima-cravo-2020",
      "caires-guimaraes-2018",
      "pauletti-motta-2019",
      "raij-1997",
      "sobral-2015",
      "sousa-lobato-2004",
      "teixeira-2017",
    ]);
  });
});
