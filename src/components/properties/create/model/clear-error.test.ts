import { describe, expect, it } from "vitest";
import { clearFieldError } from "./clear-error";

describe("clearFieldError", () => {
  it("drops only the edited field's message", () => {
    const outcome = { status: "invalid", messages: { name: "a", polygon: "b" } } as const;
    expect(clearFieldError(outcome, "name")).toEqual({ status: "invalid", messages: { polygon: "b" } });
  });

  it("returns the same outcome when the field has no message", () => {
    const outcome = { status: "invalid", messages: { polygon: "b" } } as const;
    expect(clearFieldError(outcome, "name")).toBe(outcome);
  });

  it("leaves other outcomes untouched", () => {
    const failed = { status: "failed", message: "x" } as const;
    expect(clearFieldError(failed, "name")).toBe(failed);
    expect(clearFieldError(undefined, "name")).toBeUndefined();
  });
});
