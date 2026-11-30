import { describe, expect, it } from "vitest";
import { MAX_NAME_LENGTH } from "@/lib/auth-rules";
import { isValidSignUpName } from "./sign-up-name";

describe("isValidSignUpName", () => {
  it("accepts a name up to the maximum length", () => {
    expect(MAX_NAME_LENGTH).toBe(100);
    expect(isValidSignUpName("Ana")).toBe(true);
    expect(isValidSignUpName("a".repeat(MAX_NAME_LENGTH))).toBe(true);
  });

  it("rejects a name above the maximum length, since it is rendered in e-mails", () => {
    expect(isValidSignUpName("a".repeat(MAX_NAME_LENGTH + 1))).toBe(false);
  });

  it("CA05: rejects an empty or blank name", () => {
    expect(isValidSignUpName("")).toBe(false);
    expect(isValidSignUpName("   ")).toBe(false);
  });

  it("rejects a non-string name", () => {
    expect(isValidSignUpName(undefined)).toBe(false);
    expect(isValidSignUpName(42)).toBe(false);
  });
});
