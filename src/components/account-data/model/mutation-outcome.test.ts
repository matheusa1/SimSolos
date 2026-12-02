import { describe, expect, it } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import { createMutationGuard, failureMessage, mutationFeedback, outcomeOfResult, type MutationOutcome } from "./mutation-outcome";

const texts = ptBR.accountData.failures;

describe("outcomeOfResult", () => {
  it("is ok for a successful account result", () => {
    expect(outcomeOfResult({ ok: true, data: 1 })).toEqual({ ok: true });
  });

  it("keeps the failure reason", () => {
    expect(outcomeOfResult({ ok: false, reason: "unavailable" })).toEqual({ ok: false, reason: "unavailable" });
  });
});

describe("failureMessage", () => {
  it("has no message on success or for an ignored repeated submit", () => {
    expect(failureMessage({ ok: true })).toBeNull();
    expect(failureMessage({ ok: false, reason: "busy" })).toBeNull();
  });

  it.each([
    ["unavailable", texts.unavailable],
    ["unauthenticated", texts.unauthenticated],
    ["invalid", texts.invalid],
    ["notFound", texts.notFound],
    ["notReady", texts.notReady],
  ] as const)("explains a %s failure in pt-BR", (reason, message) => {
    expect(failureMessage({ ok: false, reason })).toBe(message);
    expect(message).not.toBe("");
  });
});

describe("createMutationGuard", () => {
  it("runs one change at a time and answers busy to a repeated submit", async () => {
    const guard = createMutationGuard();
    let finish = () => undefined as void;
    const first = guard.run(() => new Promise<MutationOutcome>((resolve) => (finish = () => resolve({ ok: true }))));
    expect(guard.isBusy()).toBe(true);
    expect(await guard.run(async () => ({ ok: true }))).toEqual({ ok: false, reason: "busy" });
    finish();
    expect(await first).toEqual({ ok: true });
    expect(guard.isBusy()).toBe(false);
  });

  it("CA23: turns a thrown error into an unavailable failure and frees the guard", async () => {
    const guard = createMutationGuard();
    expect(await guard.run(() => Promise.reject(new Error("network")))).toEqual({ ok: false, reason: "unavailable" });
    expect(guard.isBusy()).toBe(false);
  });

  it("notifies when it gets busy and free", async () => {
    const changes: boolean[] = [];
    const guard = createMutationGuard((busy) => changes.push(busy));
    await guard.run(async () => ({ ok: true }));
    expect(changes).toEqual([true, false]);
  });
});

describe("mutationFeedback", () => {
  it("is done after a successful change", () => {
    expect(mutationFeedback({ ok: true })).toEqual({ kind: "done" });
  });

  it("ignores a repeated submit, leaving the screen as it is", () => {
    expect(mutationFeedback({ ok: false, reason: "busy" })).toEqual({ kind: "ignored" });
  });

  it("CA23: explains any other failure in pt-BR", () => {
    expect(mutationFeedback({ ok: false, reason: "unavailable" })).toEqual({ kind: "failed", reason: "unavailable", message: texts.unavailable });
  });
});
