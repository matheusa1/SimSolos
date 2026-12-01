import { describe, expect, it } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import { removalUpdate, savedSectionState } from "./saved-section-model";

const { accountData } = ptBR;

describe("savedSectionState", () => {
  it("lists the templates without a notice once ready", () => {
    expect(savedSectionState("ready")).toEqual({ showsList: true, notice: null });
  });

  it("CA23: lists this browser's templates with a notice when the session is unverified", () => {
    expect(savedSectionState("unverified")).toEqual({ showsList: true, notice: { kind: "unverified", text: accountData.sessionUnverified } });
  });

  it.each([
    ["loading", accountData.templatesLoading],
    ["unavailable", accountData.templatesUnavailable],
  ] as const)("CA23: hides the list while %s, which would read as no template", (availability, text) => {
    expect(savedSectionState(availability)).toEqual({ showsList: false, notice: { kind: availability, text } });
  });
});

describe("removalUpdate", () => {
  it("announces the removal and moves focus to the section title", () => {
    expect(removalUpdate({ ok: true }, "Lab")).toEqual({ announcement: "Mapeamento Lab excluído", focusTitle: true });
  });

  it("CA23: explains a failed removal with its own message and keeps focus on the item", () => {
    expect(removalUpdate({ ok: false, reason: "unavailable" }, "Lab")).toEqual({
      announcement: accountData.removeFailures.unavailable,
      focusTitle: false,
    });
    expect(accountData.removeFailures.unavailable).not.toBe(accountData.failures.unavailable);
  });

  it("moves focus to the title when the item is gone from the account, since the reload removes it", () => {
    expect(removalUpdate({ ok: false, reason: "notFound" }, "Lab")).toEqual({
      announcement: accountData.removeFailures.notFound,
      focusTitle: true,
    });
  });

  it("ignores a repeated click while removing", () => {
    expect(removalUpdate({ ok: false, reason: "busy" }, "Lab")).toBeNull();
  });
});
