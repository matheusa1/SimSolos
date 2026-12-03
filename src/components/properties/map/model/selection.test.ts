import { describe, expect, it } from "vitest";
import { mapItem } from "./fixtures";
import { selectedProperty, selectionReducer } from "./selection";

describe("selectionReducer", () => {
  it("CA04: selects a property and moves to another", () => {
    expect(selectionReducer(null, { type: "select", id: "a" })).toBe("a");
    expect(selectionReducer("a", { type: "select", id: "b" })).toBe("b");
  });

  it("CA04: closing the popup leaves nothing selected", () => {
    expect(selectionReducer("a", { type: "close" })).toBeNull();
  });

  it("CA10: removing the selected property clears the selection", () => {
    expect(selectionReducer("a", { type: "removed", id: "a" })).toBeNull();
  });

  it("CA10: removing another property keeps the selection", () => {
    expect(selectionReducer("a", { type: "removed", id: "b" })).toBe("a");
  });
});

describe("selectedProperty", () => {
  it("CA10: a selected id that is not in the list selects nothing", () => {
    expect(selectedProperty([mapItem({ id: "a" })], "gone")).toBeNull();
    expect(selectedProperty([], null)).toBeNull();
  });

  it("CA09: a just created id is selected once the reloaded list has it", () => {
    const id = selectionReducer(null, { type: "select", id: "new" });
    const created = mapItem({ id: "new" });
    expect(selectedProperty([], id)).toBeNull();
    expect(selectedProperty([created, mapItem()], id)).toBe(created);
  });
});
