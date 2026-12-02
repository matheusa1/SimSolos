import { describe, expect, it } from "vitest";
import { forgetRemoval, pendingFocusTarget, type PendingFocus } from "./pending-focus";

const removal: PendingFocus = { kind: "removal", id: "a", ids: ["a", "b"], page: 1 };
const pageChange: PendingFocus = { kind: "pageChange", page: 1 };

describe("pending focus of the history list", () => {
  it("CA13: goes to the list heading once pagination changed the page", () => {
    expect(pendingFocusTarget(pageChange, { ids: ["c"], page: 2 })).toEqual({ kind: "list" });
  });

  it("CA13: waits while the same page is shown", () => {
    expect(pendingFocusTarget(pageChange, { ids: ["a"], page: 1 })).toBeNull();
  });

  it("CA17: follows the deletion rules for a removal", () => {
    expect(pendingFocusTarget(removal, { ids: ["b"], page: 1 })).toEqual({ kind: "item", id: "b" });
    expect(pendingFocusTarget(removal, { ids: ["a", "b"], page: 1 })).toBeNull();
  });

  it("has no target with nothing pending, as on the first load", () => {
    expect(pendingFocusTarget(null, { ids: ["a"], page: 1 })).toBeNull();
  });

  it("forgets only the removal of the given item", () => {
    expect(forgetRemoval(removal, "a")).toBeNull();
    expect(forgetRemoval(removal, "b")).toBe(removal);
    expect(forgetRemoval(pageChange, "a")).toBe(pageChange);
    expect(forgetRemoval(null, "a")).toBeNull();
  });
});
