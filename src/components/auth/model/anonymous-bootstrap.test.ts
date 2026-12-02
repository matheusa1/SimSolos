import { describe, expect, it, vi } from "vitest";
import { createAnonymousBootstrap, shouldCreateAnonymousSession } from "./anonymous-bootstrap";
import * as sessions from "./testing/session-snapshots";

function setup(signIn: () => Promise<unknown> = async () => ({})) {
  const spy = vi.fn(signIn);
  return { spy, bootstrap: createAnonymousBootstrap(spy) };
}

describe("shouldCreateAnonymousSession", () => {
  it("creates one when the session is resolved as absent", () => {
    expect(shouldCreateAnonymousSession(sessions.absent, "/analysis")).toBe(true);
  });

  it.each([
    ["is loading", sessions.loading],
    ["is being refetched", sessions.refetching],
    ["could not be read", sessions.broken],
    ["is anonymous", sessions.anonymous],
    ["belongs to an account", sessions.registered],
  ])("does not create one when the session %s", (_label, snapshot) => {
    expect(shouldCreateAnonymousSession(snapshot, "/analysis")).toBe(false);
  });

  it.each(["/confirm-email", "/reset-password"])("stays out of the %s flow", (pathname) => {
    expect(shouldCreateAnonymousSession(sessions.absent, pathname)).toBe(false);
  });
});

describe("createAnonymousBootstrap", () => {
  it("signs in only once however many times it is synced", () => {
    const { spy, bootstrap } = setup();
    bootstrap.sync(sessions.absent, "/");
    bootstrap.sync(sessions.absent, "/");
    bootstrap.sync(sessions.absent, "/analysis");
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["rejects", () => Promise.reject(new Error("offline"))],
    ["throws", () => { throw new Error("offline"); }],
  ])("ignores a sign-in that %s and never retries it", async (_label, signIn) => {
    const { spy, bootstrap } = setup(signIn);
    bootstrap.sync(sessions.absent, "/");
    await Promise.resolve();
    bootstrap.sync(sessions.loading, "/");
    bootstrap.sync(sessions.absent, "/");
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("signs in once more after an existing session ends", () => {
    const { spy, bootstrap } = setup();
    bootstrap.sync(sessions.absent, "/");
    bootstrap.sync(sessions.registered, "/");
    bootstrap.sync(sessions.absent, "/");
    bootstrap.sync(sessions.absent, "/");
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it("can still sign in after leaving a blocked flow", () => {
    const { spy, bootstrap } = setup();
    bootstrap.sync(sessions.absent, "/reset-password");
    expect(spy).not.toHaveBeenCalled();
    bootstrap.sync(sessions.absent, "/login");
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("does nothing while held, and catches up when released", () => {
    const { spy, bootstrap } = setup();
    bootstrap.sync(sessions.registered, "/");
    const release = bootstrap.hold();
    bootstrap.sync(sessions.absent, "/");
    expect(spy).not.toHaveBeenCalled();
    release();
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("stays held until every hold is released", () => {
    const { spy, bootstrap } = setup();
    const releaseFirst = bootstrap.hold();
    const releaseSecond = bootstrap.hold();
    bootstrap.sync(sessions.absent, "/");
    releaseFirst();
    expect(spy).not.toHaveBeenCalled();
    releaseSecond();
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("is settled when no sign-in is in flight", async () => {
    await expect(setup().bootstrap.settled()).resolves.toBeUndefined();
  });

  it.each([
    ["succeeds", (finish: PromiseWithResolvers<unknown>) => finish.resolve({})],
    ["fails", (finish: PromiseWithResolvers<unknown>) => finish.reject(new Error("offline"))],
  ])("settles only after the sign-in in flight %s", async (_label, end) => {
    const request = Promise.withResolvers<unknown>();
    const { bootstrap } = setup(() => request.promise);
    bootstrap.sync(sessions.absent, "/");
    const settled = vi.fn();
    const waiting = bootstrap.settled().then(settled);
    await new Promise((resolve) => setImmediate(resolve));
    expect(settled).not.toHaveBeenCalled();
    end(request);
    await waiting;
    expect(settled).toHaveBeenCalledOnce();
  });
});
