import { describe, expect, it, vi } from "vitest";
import type { AccountResult } from "@/server/account/with-account";
import { createAccountResource } from "./account-resource";

type Deferred = { resolve: (result: AccountResult<string[]>) => void; reject: (error: unknown) => void };

/** A load whose answers are given by the test, in any order. */
function controlledLoad() {
  const calls: Deferred[] = [];
  const load = vi.fn(
    () => new Promise<AccountResult<string[]>>((resolve, reject) => calls.push({ resolve, reject })),
  );
  return { load, calls, answer: (index: number, data: string[]) => calls[index]?.resolve({ ok: true, data }) };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const SHORT_MS = 20;

function setup(timeoutMs = 1000) {
  const control = controlledLoad();
  const resource = createAccountResource({ load: control.load, timeoutMs });
  return { ...control, resource };
}

describe("createAccountResource", () => {
  it("starts idle, without data, before any account is selected", () => {
    const { resource, load } = setup();
    expect(resource.getSnapshot()).toEqual({ userId: null, status: "idle", data: null, loading: false });
    expect(load).not.toHaveBeenCalled();
  });

  it("CA19/CA20: loads the data of the selected account", async () => {
    const { resource, answer } = setup();
    resource.select("u1");
    expect(resource.getSnapshot()).toMatchObject({ userId: "u1", status: "loading", data: null, loading: true });
    answer(0, ["Lab"]);
    await flush();
    expect(resource.getSnapshot()).toEqual({ userId: "u1", status: "ready", data: ["Lab"], loading: false });
  });

  it("does not load again when the same account is selected again", () => {
    const { resource, load } = setup();
    resource.select("u1");
    resource.select("u1");
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("CA08: drops the data from memory when the account leaves or another one comes in", async () => {
    const { resource, answer } = setup();
    resource.select("u1");
    answer(0, ["Lab A"]);
    await flush();
    resource.select("u2");
    expect(resource.getSnapshot()).toMatchObject({ userId: "u2", status: "loading", data: null });
    resource.select(null);
    expect(resource.getSnapshot()).toEqual({ userId: null, status: "idle", data: null, loading: false });
  });

  it("CA18: discards a late answer that belongs to the previous account", async () => {
    const { resource, answer } = setup();
    resource.select("u1");
    resource.select("u2");
    answer(0, ["Lab of u1"]);
    await flush();
    expect(resource.getSnapshot()).toMatchObject({ userId: "u2", data: null, loading: true });
    answer(1, ["Lab of u2"]);
    await flush();
    expect(resource.getSnapshot()).toMatchObject({ userId: "u2", data: ["Lab of u2"] });
  });

  it("CA08: discards an answer that arrives after the account left", async () => {
    const { resource, answer } = setup();
    resource.select("u1");
    resource.select(null);
    answer(0, ["Lab"]);
    await flush();
    expect(resource.getSnapshot()).toEqual({ userId: null, status: "idle", data: null, loading: false });
  });

  it("CA19/CA20: refresh reloads, keeping the data shown until the answer", async () => {
    const { resource, answer, load } = setup();
    resource.select("u1");
    answer(0, ["Old"]);
    await flush();
    resource.refresh();
    expect(load).toHaveBeenCalledTimes(2);
    expect(resource.getSnapshot()).toMatchObject({ status: "ready", data: ["Old"], loading: true });
    answer(1, ["New"]);
    await flush();
    expect(resource.getSnapshot()).toMatchObject({ status: "ready", data: ["New"], loading: false });
  });

  it("refresh does nothing without an account", () => {
    const { resource, load } = setup();
    resource.refresh();
    expect(load).not.toHaveBeenCalled();
  });

  it("refresh does not start another load while one is already in flight", async () => {
    const { resource, answer, load } = setup();
    resource.select("u1");
    resource.refresh();
    expect(load).toHaveBeenCalledTimes(1);
    answer(0, ["Lab"]);
    await flush();
    expect(resource.getSnapshot()).toMatchObject({ data: ["Lab"], loading: false });
  });

  it.each([
    ["a failure result", (calls: Deferred[]) => calls[0]?.resolve({ ok: false, reason: "unavailable" })],
    ["a thrown error", (calls: Deferred[]) => calls[0]?.reject(new Error("network"))],
  ])("CA23: is failed without data after %s", async (_label, fail) => {
    const { resource, calls } = setup();
    resource.select("u1");
    fail(calls);
    await flush();
    expect(resource.getSnapshot()).toEqual({ userId: "u1", status: "failed", data: null, loading: false });
  });

  it("CA23: a failed refresh keeps the data already loaded", async () => {
    const { resource, answer, calls } = setup();
    resource.select("u1");
    answer(0, ["Lab"]);
    await flush();
    resource.refresh();
    calls[1]?.resolve({ ok: false, reason: "unavailable" });
    await flush();
    expect(resource.getSnapshot()).toMatchObject({ status: "ready", data: ["Lab"], loading: false });
  });

  it("CA23: never waits forever: a load past the time limit is failed", async () => {
    const { resource } = setup(SHORT_MS);
    resource.select("u1");
    await new Promise((resolve) => setTimeout(resolve, SHORT_MS * 3));
    expect(resource.getSnapshot()).toMatchObject({ status: "failed", loading: false });
  });

  it("commit applies the data of a change to the selected account and wins over loads in flight", async () => {
    const { resource, answer } = setup();
    resource.select("u1");
    expect(resource.commit("u1", ["Changed"])).toBe(true);
    expect(resource.getSnapshot()).toMatchObject({ status: "ready", data: ["Changed"], loading: false });
    answer(0, ["Stale"]);
    await flush();
    expect(resource.getSnapshot()).toMatchObject({ data: ["Changed"] });
  });

  it("CA18: commit ignores the change of an account that is no longer selected", () => {
    const { resource } = setup();
    resource.select("u2");
    expect(resource.commit("u1", ["Foreign"])).toBe(false);
    expect(resource.getSnapshot().data).toBeNull();
  });

  it("keeps the snapshot stable until a change and notifies subscribers", async () => {
    const { resource, answer } = setup();
    const listener = vi.fn();
    const unsubscribe = resource.subscribe(listener);
    expect(resource.getSnapshot()).toBe(resource.getSnapshot());
    resource.select("u1");
    answer(0, ["Lab"]);
    await flush();
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    resource.select(null);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("settled resolves at once when nothing is loading", async () => {
    const { resource } = setup();
    expect(await resource.settled(SHORT_MS)).toMatchObject({ status: "idle" });
  });

  it("settled waits for the load in flight", async () => {
    const { resource, answer } = setup();
    resource.select("u1");
    const settled = resource.settled(1000);
    answer(0, ["Lab"]);
    expect(await settled).toMatchObject({ status: "ready", data: ["Lab"], loading: false });
  });

  it("CA23: settled gives up after its time limit with the snapshot still loading", async () => {
    const { resource } = setup();
    resource.select("u1");
    expect(await resource.settled(SHORT_MS)).toMatchObject({ status: "loading", loading: true });
  });

  it("CA21: reload supersedes a load in flight, whose older answer is discarded", async () => {
    const { resource, answer, load } = setup();
    resource.select("u1");
    resource.reload();
    expect(load).toHaveBeenCalledTimes(2);
    answer(1, ["Lab", "Imported"]);
    answer(0, ["Lab"]);
    await flush();
    expect(resource.getSnapshot()).toEqual({ userId: "u1", status: "ready", data: ["Lab", "Imported"], loading: false });
  });

  it("reload does nothing without a selected account", () => {
    const { resource, load } = setup();
    resource.reload();
    expect(load).not.toHaveBeenCalled();
  });
});
