import { describe, expect, it } from "vitest";
import { canonicalRedirect, historyHref, paginationView, pageAfterDelete, pageBeforeDelete, historyTitle } from "./pagination";

describe("history pagination", () => {
  it("builds the address of a page, the first one without a parameter", () => {
    expect(historyHref(1)).toBe("/history");
    expect(historyHref(3)).toBe("/history?page=3");
  });

  it.each([
    [undefined, "Histórico"],
    ["1", "Histórico"],
    ["abc", "Histórico"],
    ["12", "Histórico, página 12"],
  ])("titles the page asked as %j", (raw, title) => {
    expect(historyTitle(raw)).toBe(title);
  });

  it("CA13: has no pagination with a single page", () => {
    expect(paginationView(1, 1)).toBeNull();
  });

  it.each([
    [1, null, "/history?page=2", null, 2],
    [2, "/history", "/history?page=3", 1, 3],
    [3, "/history?page=2", null, 2, null],
  ])("CA13: links and pages around page %i of 3", (page, previousHref, nextHref, previousPage, nextPage) => {
    expect(paginationView(page, 3)).toEqual({
      position: `Página ${page} de 3`,
      previousHref,
      nextHref,
      previousPage,
      nextPage,
    });
  });

  it("keeps the address when it shows the requested page", () => {
    expect(canonicalRedirect(undefined, 1)).toBeNull();
    expect(canonicalRedirect("1", 1)).toBeNull();
    expect(canonicalRedirect("2", 2)).toBeNull();
  });

  it.each([
    ["9", 2, "/history?page=2"],
    ["abc", 1, "/history"],
    ["0", 1, "/history"],
    [["2", "3"], 1, "/history"],
  ])("CA17: replaces the invalid page %j by the one shown", (raw, shown, href) => {
    expect(canonicalRedirect(raw, shown)).toBe(href);
  });

  it("CA17: leaves a page that lost its last item for the previous one", () => {
    expect(pageAfterDelete(3, 1)).toBe("/history?page=2");
  });

  it("CA17: stays when items remain or on the first page", () => {
    expect(pageAfterDelete(3, 2)).toBeNull();
    expect(pageAfterDelete(1, 1)).toBeNull();
  });

  it("CA04: gives the previous page number when the only item of a later page is deleted", () => {
    expect(pageBeforeDelete(3, 1)).toBe(2);
  });

  it("CA05: gives no page when items remain or on the first page", () => {
    expect(pageBeforeDelete(3, 2)).toBeNull();
    expect(pageBeforeDelete(1, 1)).toBeNull();
  });
});
