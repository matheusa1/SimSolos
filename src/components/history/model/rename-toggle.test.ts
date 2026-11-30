import { describe, expect, it } from "vitest";
import { renameToggleStep } from "./rename-toggle";

describe("rename button", () => {
  it("opens and closes the form", () => {
    expect(renameToggleStep(false, false)).toBe("open");
    expect(renameToggleStep(true, false)).toBe("close");
  });

  it("CA16: does nothing while the name is being saved", () => {
    expect(renameToggleStep(true, true)).toBe("ignore");
    expect(renameToggleStep(false, true)).toBe("ignore");
  });
});
