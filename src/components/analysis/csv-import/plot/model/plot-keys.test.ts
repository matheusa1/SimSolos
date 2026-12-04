import { describe, expect, it } from "vitest";
import { markerKeyAction } from "./plot-keys";

describe("marker keys", () => {
  it.each([
    ["ArrowUp", "up"],
    ["ArrowDown", "down"],
    ["ArrowLeft", "left"],
    ["ArrowRight", "right"],
  ])("CA07: %s nudges %s", (key, direction) => {
    expect(markerKeyAction(key)).toEqual({ type: "nudge", direction });
  });

  it.each(["Delete", "Backspace"])("CA05: %s removes the position", (key) => {
    expect(markerKeyAction(key)).toEqual({ type: "remove" });
  });

  it("ignores any other key, so Tab and Escape keep their meaning", () => {
    expect(markerKeyAction("Tab")).toBeNull();
    expect(markerKeyAction("Escape")).toBeNull();
    expect(markerKeyAction("a")).toBeNull();
  });

  it("does not treat inherited object keys as keys", () => {
    expect(markerKeyAction("constructor")).toBeNull();
    expect(markerKeyAction("toString")).toBeNull();
    expect(markerKeyAction("")).toBeNull();
  });
});
