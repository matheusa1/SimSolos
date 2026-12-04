import { describe, expect, it } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import { acceptLabel, isImporting } from "./offer-step";

describe("isImporting", () => {
  it("is true only for a question with an import running", () => {
    const question = { kind: "question", summary: "s", failure: null } as const;
    expect(isImporting({ ...question, importing: true })).toBe(true);
    expect(isImporting({ ...question, importing: false })).toBe(false);
    expect(isImporting({ kind: "imported", message: "ok" })).toBe(false);
    expect(isImporting(null)).toBe(false);
  });
});

describe("acceptLabel", () => {
  it.each([
    [false, false, ptBR.accountImport.accept],
    [false, true, ptBR.accountImport.retry],
    [true, false, ptBR.accountImport.importing],
    [true, true, ptBR.accountImport.importing],
  ])("importing %s, failed %s: %s", (importing, failed, label) => {
    expect(acceptLabel({ importing, failed })).toBe(label);
  });
});
