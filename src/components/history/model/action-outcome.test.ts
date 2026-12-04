import { describe, expect, it } from "vitest";
import { deleteOutcome, renameOutcome, runHistoryAction } from "./action-outcome";

const ok = { ok: true, data: undefined } as const;
const failure = (reason: "unauthenticated" | "unavailable" | "notFound" | "invalid") => ({ ok: false, reason }) as const;

describe("history action outcome", () => {
  it("CA16: announces a changed and an erased name", () => {
    expect(renameOutcome(ok, "Novo")).toEqual({ status: "done", message: "Nome atualizado." });
    expect(renameOutcome(ok, null)).toEqual({ status: "done", message: "Nome removido." });
  });

  it("CA17: announces the deletion", () => {
    expect(deleteOutcome(ok)).toEqual({ status: "done", message: "Análise excluída." });
  });

  it("CA18: an item that is not there anymore leaves the list", () => {
    const gone = { status: "gone", message: "Essa análise não está mais no histórico." };
    expect(deleteOutcome(failure("notFound"))).toEqual(gone);
    expect(renameOutcome(failure("notFound"), "a")).toEqual(gone);
  });

  it.each([
    ["unavailable", "Não foi possível excluir a análise agora. Tente novamente em instantes."],
    ["invalid", "Não foi possível excluir a análise agora. Tente novamente em instantes."],
    ["unauthenticated", "Sua sessão terminou. Entre novamente para continuar."],
  ] as const)("CA23: explains a deletion refused as %s", (reason, message) => {
    expect(deleteOutcome(failure(reason))).toMatchObject({ status: "failed", message });
  });

  it("CA09: announces and explains the deletion of a sampling with its own texts", () => {
    expect(deleteOutcome(ok, "sampling")).toEqual({ status: "done", message: "Amostragem excluída." });
    expect(deleteOutcome(failure("notFound"), "sampling")).toEqual({ status: "gone", message: "Essa amostragem não está mais no histórico." });
    expect(deleteOutcome(failure("unavailable"), "sampling")).toMatchObject({
      status: "failed",
      message: "Não foi possível excluir a amostragem agora. Tente novamente em instantes.",
    });
    expect(deleteOutcome(failure("unauthenticated"), "sampling")).toMatchObject({ needsSignIn: true });
  });

  it("CA16: explains a refused name", () => {
    expect(renameOutcome(failure("invalid"), "x")).toEqual({ status: "failed", message: "Nome inválido. Revise e tente novamente.", needsSignIn: false });
    expect(renameOutcome(failure("unavailable"), "x")).toMatchObject({ message: "Não foi possível salvar o nome agora. Tente novamente em instantes." });
  });

  it("offers signing in only when the session ended", () => {
    expect(deleteOutcome(failure("unauthenticated"))).toMatchObject({ needsSignIn: true });
    expect(deleteOutcome(failure("unavailable"))).toMatchObject({ needsSignIn: false });
  });

  it("CA23: a request that throws counts as unavailable", async () => {
    await expect(runHistoryAction(() => Promise.reject(new Error("offline")))).resolves.toEqual(failure("unavailable"));
    await expect(runHistoryAction(() => Promise.resolve(ok))).resolves.toEqual(ok);
  });
});
