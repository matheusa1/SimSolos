import { describe, expect, it } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import { restoreAllUpdate, shouldCloseEditor, tablesControls } from "./tables-controls-model";

const idle = { availability: "ready", saving: false, isEditorOpen: false } as const;

describe("tablesControls", () => {
  it("allows editing once the active source is ready", () => {
    expect(tablesControls(idle)).toEqual({
      isReady: true,
      isSaving: false,
      isEditingBlocked: false,
      isRestoringAll: false,
      availabilityNotice: null,
    });
  });

  it("blocks editing while loading, without mentioning an account", () => {
    expect(tablesControls({ ...idle, availability: "loading" })).toMatchObject({
      isEditingBlocked: true,
      availabilityNotice: { kind: "loading", text: ptBR.accountData.overridesLoading },
    });
  });

  it("CA23: blocks editing and explains when the account bounds are unavailable", () => {
    expect(tablesControls({ ...idle, availability: "unavailable" })).toMatchObject({
      isEditingBlocked: true,
      availabilityNotice: { kind: "unavailable", text: ptBR.accountData.overridesUnavailable },
    });
  });

  it("CA23: with an unverified session, allows editing this browser's bounds and says so", () => {
    expect(tablesControls({ ...idle, availability: "unverified" })).toMatchObject({
      isReady: true,
      isEditingBlocked: false,
      availabilityNotice: { kind: "unverified", text: ptBR.accountData.sessionUnverified },
    });
  });

  it("blocks editing while saving and reports a save made outside the dialog", () => {
    expect(tablesControls({ ...idle, saving: true })).toMatchObject({ isEditingBlocked: true, isRestoringAll: true });
  });

  it("leaves the announcement of a save to the open dialog", () => {
    expect(tablesControls({ ...idle, saving: true, isEditorOpen: true }).isRestoringAll).toBe(false);
  });
});

describe("shouldCloseEditor", () => {
  it("closes on a close request", () => {
    expect(shouldCloseEditor(false, false)).toBe(true);
  });

  it("stays open while saving, so a failure is not lost", () => {
    expect(shouldCloseEditor(false, true)).toBe(false);
  });

  it("ignores an open request", () => {
    expect(shouldCloseEditor(true, false)).toBe(false);
  });
});

describe("restoreAllUpdate", () => {
  it("announces the restored defaults and moves focus, since the button goes away", () => {
    expect(restoreAllUpdate({ ok: true })).toEqual({ failure: null, announcement: "Faixas padrão restauradas.", moveFocus: true });
  });

  it("CA23: keeps the button and says why the account could not be changed", () => {
    expect(restoreAllUpdate({ ok: false, reason: "unavailable" })).toEqual({
      failure: ptBR.accountData.failures.unavailable,
      announcement: "",
      moveFocus: false,
    });
  });

  it("ignores a repeated click", () => {
    expect(restoreAllUpdate({ ok: false, reason: "busy" })).toBeNull();
  });
});
