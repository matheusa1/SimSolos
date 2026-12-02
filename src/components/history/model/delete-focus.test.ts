import { describe, expect, it } from "vitest";
import { focusAfterDelete } from "./delete-focus";

const pending = { id: "b", ids: ["a", "b", "c"], page: 2 };

describe("focus after a deletion", () => {
  it("waits while the deleted item is still listed", () => {
    expect(focusAfterDelete(pending, { ids: ["a", "b", "c"], page: 2 })).toBeNull();
  });

  it("CA17: goes to the item that took its place", () => {
    expect(focusAfterDelete(pending, { ids: ["a", "c", "d"], page: 2 })).toEqual({ kind: "item", id: "c" });
  });

  it("CA17: goes to the new last item when the last one was deleted", () => {
    expect(focusAfterDelete({ ...pending, id: "c" }, { ids: ["a", "b"], page: 2 })).toEqual({ kind: "item", id: "b" });
  });

  it("CA17: goes to the list heading when the page changed or nothing is left", () => {
    expect(focusAfterDelete(pending, { ids: ["x"], page: 1 })).toEqual({ kind: "list" });
    expect(focusAfterDelete(pending, { ids: [], page: 2 })).toEqual({ kind: "list" });
  });
});
