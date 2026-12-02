import { describe, expect, it } from "vitest";
import { emailSuccessMessage, formRefusalMessage } from "./outcome-messages";

describe("formRefusalMessage", () => {
  it.each([
    { status: "failed" as const, message: "failed" },
    { status: "invalidCredentials" as const, message: "invalidCredentials" },
  ])("gives the message of a $status outcome", (outcome) => {
    expect(formRefusalMessage(outcome)).toBe(outcome.message);
  });

  it.each([
    undefined,
    { status: "invalid" as const, fieldErrors: {} },
    { status: "signedIn" as const },
    { status: "unverified" as const, email: "a@b.co", message: "shown by the notice" },
    { status: "invalidLink" as const, message: "shown by the link panel" },
    { status: "sent" as const, message: "a success" },
  ])("gives nothing for %o", (outcome) => {
    expect(formRefusalMessage(outcome)).toBeUndefined();
  });
});

describe("emailSuccessMessage", () => {
  it.each([
    { status: "requested" as const, message: "requested" },
    { status: "sent" as const, message: "sent" },
  ])("gives the message of a $status outcome", (outcome) => {
    expect(emailSuccessMessage(outcome)).toBe(outcome.message);
  });

  it.each([
    undefined,
    { status: "invalid" as const, fieldErrors: {} },
    { status: "failed" as const, message: "no" },
  ])("gives nothing for %o", (outcome) => {
    expect(emailSuccessMessage(outcome)).toBeUndefined();
  });
});
