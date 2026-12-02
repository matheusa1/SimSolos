import { describe, expect, it } from "vitest";
import { deletePropertyOutcome, runDeletion } from "./delete-outcome";

describe("deletePropertyOutcome", () => {
  it("CA10: success is done", () => {
    expect(deletePropertyOutcome({ ok: true, data: undefined })).toEqual({ status: "done" });
  });

  it("CA10: an already removed property counts as gone", () => {
    expect(deletePropertyOutcome({ ok: false, reason: "notFound" })).toEqual({ status: "gone" });
  });

  it("CA17: unavailable fails with the unavailability message", () => {
    expect(deletePropertyOutcome({ ok: false, reason: "unavailable" })).toEqual({
      status: "failed",
      message: "Não foi possível excluir a propriedade agora. Nada foi alterado.",
      needsSignIn: false,
    });
  });

  it("an ended session fails asking to sign in", () => {
    expect(deletePropertyOutcome({ ok: false, reason: "unauthenticated" })).toMatchObject({ status: "failed", needsSignIn: true });
  });
});

describe("runDeletion", () => {
  it("CA17: a rejected request is unavailable", async () => {
    const outcome = await runDeletion(() => Promise.reject(new Error("network")));
    expect(outcome).toMatchObject({ status: "failed", needsSignIn: false });
  });

  it("passes the result of the request through", async () => {
    expect(await runDeletion(async () => ({ ok: true, data: undefined }))).toEqual({ status: "done" });
  });
});
