import { describe, expect, it, vi } from "vitest";
import { signInHoldingBootstrap, signOutAndLeave } from "./session-handover";

function fakeGate(log: string[], settled: () => Promise<void> = async () => {}) {
  return {
    hold: () => {
      log.push("hold");
      return () => void log.push("release");
    },
    settled: async () => {
      await settled();
      log.push("settled");
    },
  };
}

function answering<Status extends string>(log: string[], status: Status) {
  return async () => {
    log.push("request");
    return { status };
  };
}

describe("signInHoldingBootstrap", () => {
  it("waits for the anonymous sign-in in flight before signing in, and keeps holding", async () => {
    const log: string[] = [];
    const inFlight = Promise.withResolvers<void>();
    const outcome = signInHoldingBootstrap(fakeGate(log, () => inFlight.promise), answering(log, "signedIn"));
    await new Promise((resolve) => setImmediate(resolve));
    expect(log).toEqual(["hold"]);
    inFlight.resolve();
    expect(await outcome).toEqual({ status: "signedIn" });
    expect(log).toEqual(["hold", "settled", "request"]);
  });

  it.each(["invalid", "failed", "invalidCredentials", "unverified"])("releases when the outcome is %s", async (status) => {
    const log: string[] = [];
    expect(await signInHoldingBootstrap(fakeGate(log), answering(log, status))).toEqual({ status });
    expect(log).toEqual(["hold", "settled", "request", "release"]);
  });

  it("releases when the sign-in rejects", async () => {
    const log: string[] = [];
    const rejects = () => Promise.reject(new Error("boom"));
    await expect(signInHoldingBootstrap(fakeGate(log), rejects)).rejects.toThrow("boom");
    expect(log).toEqual(["hold", "settled", "release"]);
  });
});

describe("signOutAndLeave", () => {
  it("CA08: holds, signs out and leaves, without releasing", async () => {
    const log: string[] = [];
    const leave = () => void log.push("leave");
    const outcome = await signOutAndLeave(fakeGate(log), answering(log, "signedOut"), leave);
    expect(outcome).toEqual({ status: "signedOut" });
    expect(log).toEqual(["hold", "request", "leave"]);
  });

  it("CA08: releases and stays when the sign-out fails", async () => {
    const log: string[] = [];
    const leave = vi.fn();
    const failed = async () => ({ status: "failed" as const, message: "no" });
    expect(await signOutAndLeave(fakeGate(log), failed, leave)).toEqual({ status: "failed", message: "no" });
    expect(leave).not.toHaveBeenCalled();
    expect(log).toEqual(["hold", "release"]);
  });
});
