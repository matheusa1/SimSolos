import { describe, expect, it } from "vitest";
import { alertMessage, outcomeMessages } from "./outcome-view";

describe("outcomeMessages", () => {
  it("returns the field messages of an invalid outcome", () => {
    expect(outcomeMessages({ status: "invalid", messages: { name: "x" } })).toEqual({ name: "x" });
  });

  it("is empty for any other outcome or none", () => {
    expect(outcomeMessages(undefined)).toEqual({});
    expect(outcomeMessages({ status: "created", id: "1" })).toEqual({});
  });
});

describe("alertMessage", () => {
  it("CA17: a failed or signed-out outcome alerts with its message", () => {
    expect(alertMessage({ status: "failed", message: "boom" })).toBe("boom");
    expect(alertMessage({ status: "needsSignIn", message: "login" })).toBe("login");
  });

  it("a form-level refusal alerts with the form message", () => {
    expect(alertMessage({ status: "invalid", messages: { form: "root" } })).toBe("root");
  });

  it("field refusals and success do not alert", () => {
    expect(alertMessage({ status: "invalid", messages: { name: "x" } })).toBeUndefined();
    expect(alertMessage({ status: "created", id: "1" })).toBeUndefined();
    expect(alertMessage(undefined)).toBeUndefined();
  });
});
