import { describe, expect, it } from "vitest";
import { validateName } from "./rename";

describe("rename validation", () => {
  it("CA16: trims the name", () => {
    expect(validateName("  Talhão 2 ")).toEqual({ ok: true, name: "Talhão 2" });
  });

  it("CA16: a blank name erases it", () => {
    expect(validateName("   ")).toEqual({ ok: true, name: null });
  });

  it("CA16: accepts 100 characters and refuses 101", () => {
    expect(validateName("a".repeat(100))).toMatchObject({ ok: true });
    expect(validateName("a".repeat(101))).toEqual({ ok: false, message: "O nome deve ter no máximo 100 caracteres." });
  });
});
