import { describe, expect, it } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import { isTemplateSaveBlocked, saveFormUpdate } from "./save-form-update";

describe("saveFormUpdate", () => {
  it.each([
    ["saved", "saved"],
    ["exists", "exists"],
    ["empty-name", "empty"],
  ] as const)("CA19: the answer %s gives the form status %s, like in the browser", (result, status) => {
    expect(saveFormUpdate({ ok: true, result })).toEqual({ status, failure: null });
  });

  it("CA23: a failed save keeps the form as it is and says why in pt-BR", () => {
    expect(saveFormUpdate({ ok: false, reason: "unavailable" })).toEqual({ status: null, failure: ptBR.accountData.failures.unavailable });
  });

  it("ignores a repeated submit while saving", () => {
    expect(saveFormUpdate({ ok: false, reason: "busy" })).toBeNull();
  });
});

describe("isTemplateSaveBlocked", () => {
  it.each(["loading", "unavailable"] as const)("blocks saving while the templates are %s", (availability) => {
    expect(isTemplateSaveBlocked(availability, false)).toBe(true);
  });

  it.each(["ready", "unverified"] as const)("allows saving when %s", (availability) => {
    expect(isTemplateSaveBlocked(availability, false)).toBe(false);
  });

  it("blocks a repeated submit while saving", () => {
    expect(isTemplateSaveBlocked("ready", true)).toBe(true);
  });
});
