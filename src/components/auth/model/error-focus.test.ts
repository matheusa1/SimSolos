import { describe, expect, it } from "vitest";
import { planErrorFocus } from "./error-focus";

const ERRORS = { email: "Campo obrigatório" };

describe("planErrorFocus", () => {
  it("moves focus to an invalid field that does not have it", () => {
    expect(planErrorFocus(false, "email", ERRORS)).toEqual({ action: "focus" });
  });

  it("announces the error when the invalid field already has focus", () => {
    expect(planErrorFocus(true, "email", ERRORS)).toEqual({ action: "announce", message: ERRORS.email });
  });

  it("announces nothing for a field without a message", () => {
    expect(planErrorFocus(true, "name", ERRORS)).toEqual({ action: "announce", message: "" });
  });
});
