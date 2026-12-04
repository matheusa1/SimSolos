import { describe, expect, it } from "vitest";
import { firstFocusTarget, outcomeFocusTarget } from "./focus-target";

describe("firstFocusTarget", () => {
  it("CA08: the name comes before the map", () => {
    expect(firstFocusTarget({ polygon: "x", name: "y" })).toBe("name");
  });

  it("CA07: only a polygon error targets the map", () => {
    expect(firstFocusTarget({ polygon: "x" })).toBe("polygon");
  });

  it("a form-level message has no field to focus", () => {
    expect(firstFocusTarget({ form: "x" })).toBeUndefined();
  });
});

describe("outcomeFocusTarget", () => {
  it("CA08: an invalid outcome targets its first field", () => {
    expect(outcomeFocusTarget({ status: "invalid", messages: { polygon: "x" } })).toBe("polygon");
  });

  it("other outcomes have no field to focus", () => {
    expect(outcomeFocusTarget({ status: "created", id: "1" })).toBeUndefined();
    expect(outcomeFocusTarget({ status: "failed", message: "x" })).toBeUndefined();
  });
});
