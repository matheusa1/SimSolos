import { describe, expect, it } from "vitest";
import { paginationView, pageBeforeDelete } from "./pagination";

describe("history pagination", () => {
  it("CA13: has no pagination with a single page", () => {
    expect(paginationView(1, 1)).toBeNull();
  });

  it.each([
    [1, null, 2],
    [2, 1, 3],
    [3, 2, null],
  ])("CA04: pages around page %i of 3", (page, previousPage, nextPage) => {
    expect(paginationView(page, 3)).toEqual({ position: `Página ${page} de 3`, previousPage, nextPage });
  });

  it("CA04: gives the previous page number when the only item of a later page is deleted", () => {
    expect(pageBeforeDelete(3, 1)).toBe(2);
  });

  it("CA05: gives no page when items remain or on the first page", () => {
    expect(pageBeforeDelete(3, 2)).toBeNull();
    expect(pageBeforeDelete(1, 1)).toBeNull();
  });
});
