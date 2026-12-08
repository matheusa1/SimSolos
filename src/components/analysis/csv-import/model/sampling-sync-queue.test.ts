import { describe, expect, it, vi } from "vitest";
import type { AccountResult } from "@/server/account";
import type { SamplingDocument, SamplingEntry } from "@/server/sampling/types";
import { createSamplingSync, MAX_SAVE_BYTES, type SamplingSyncDeps } from "./sampling-sync-queue";

type Deferred<T> = {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (error: unknown) => void;
};

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const entry = (fileName: string): SamplingEntry => ({
  clientKey: "key",
  name: fileName,
  fileName,
  propertyId: null,
  samples: [],
});
const placement = (propertyId: string | null): SamplingDocument => ({
  name: "S",
  propertyId,
  samples: [],
});
const saved = (id: string): AccountResult<{ id: string }> => ({
  ok: true,
  data: { id },
});
const updated: AccountResult<void> = { ok: true, data: undefined };
const failed = { ok: false, reason: "unavailable" } as const;
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Fakes whose every call stays pending until the test settles it. */
function setup() {
  const saves: Deferred<AccountResult<{ id: string }>>[] = [];
  const updates: Deferred<AccountResult<void>>[] = [];
  const save = vi.fn<SamplingSyncDeps["save"]>(() => {
    saves.push(deferred());
    return saves.at(-1)!.promise;
  });
  const update = vi.fn<SamplingSyncDeps["update"]>(() => {
    updates.push(deferred());
    return updates.at(-1)!.promise;
  });
  const onFailure = vi.fn();
  const onSuccess = vi.fn();
  return {
    sync: createSamplingSync({ save, update, onFailure, onSuccess }),
    save,
    update,
    onFailure,
    onSuccess,
    saves,
    updates,
  };
}

describe("createSamplingSync", () => {
  it("CA01: start saves a new sampling and keeps its id", async () => {
    const { sync, save, saves } = setup();
    sync.start(entry("a.csv"));
    expect(save).toHaveBeenCalledWith(entry("a.csv"));
    saves[0]!.resolve(saved("s1"));
    await flush();
    expect(sync.currentId()).toBe("s1");
  });

  it("CA02: push after the save rewrites the same sampling", async () => {
    const { sync, update, saves } = setup();
    sync.start(entry("a.csv"));
    saves[0]!.resolve(saved("s1"));
    await flush();
    sync.push(placement("p1"));
    expect(update).toHaveBeenCalledWith("s1", placement("p1"));
  });

  it("CA02: push during the save waits for its id", async () => {
    const { sync, update, saves } = setup();
    sync.start(entry("a.csv"));
    sync.push(placement("p1"));
    expect(update).not.toHaveBeenCalled();
    saves[0]!.resolve(saved("s1"));
    await flush();
    expect(update).toHaveBeenCalledWith("s1", placement("p1"));
  });

  it("coalesces pushes made while another update is in flight: only the last is sent", async () => {
    const { sync, update, saves, updates } = setup();
    sync.start(entry("a.csv"));
    saves[0]!.resolve(saved("s1"));
    await flush();
    sync.push(placement("p1"));
    sync.push(placement("p2"));
    sync.push(placement("p3"));
    updates[0]!.resolve(updated);
    await flush();
    expect(update.mock.calls.map(([, sent]) => sent)).toEqual([placement("p1"), placement("p3")]);
  });

  it("coalesces pushes made during the save", async () => {
    const { sync, update, saves } = setup();
    sync.start(entry("a.csv"));
    sync.push(placement("p1"));
    sync.push(placement("p2"));
    saves[0]!.resolve(saved("s1"));
    await flush();
    expect(update.mock.calls).toEqual([["s1", placement("p2")]]);
  });

  it("a new start drops the old id and ignores a late result of the old save", async () => {
    const { sync, update, saves } = setup();
    sync.start(entry("a.csv"));
    sync.start(entry("b.csv"));
    saves[1]!.resolve(saved("s2"));
    await flush();
    saves[0]!.resolve(saved("s1"));
    await flush();
    expect(sync.currentId()).toBe("s2");
    sync.push(placement("p1"));
    expect(update).toHaveBeenCalledWith("s2", placement("p1"));
  });

  it("CA06: adopt rewrites the restored sampling without saving a new one", () => {
    const { sync, save, update } = setup();
    sync.adopt("restored");
    sync.push(placement("p1"));
    expect(save).not.toHaveBeenCalled();
    expect(sync.currentId()).toBe("restored");
    expect(update).toHaveBeenCalledWith("restored", placement("p1"));
  });

  it("reset ignores pending pushes and a late save result", async () => {
    const { sync, update, saves } = setup();
    sync.start(entry("a.csv"));
    sync.push(placement("p1"));
    sync.reset();
    saves[0]!.resolve(saved("s1"));
    await flush();
    sync.push(placement("p2"));
    expect(sync.currentId()).toBeNull();
    expect(update).not.toHaveBeenCalled();
  });

  it("pushes without any sampling are ignored", () => {
    const { sync, update } = setup();
    sync.push(placement("p1"));
    expect(update).not.toHaveBeenCalled();
  });

  it("CA02: a failed save reports it and later pushes are not sent by themselves", async () => {
    const { sync, update, onFailure, saves } = setup();
    sync.start(entry("a.csv"));
    sync.push(placement("p1"));
    saves[0]!.resolve(failed);
    await flush();
    sync.push(placement("p2"));
    expect(onFailure).toHaveBeenCalledWith("save");
    expect(update).not.toHaveBeenCalled();
  });

  it("CA02: a rejected save counts as a failure", async () => {
    const { sync, onFailure, saves } = setup();
    sync.start(entry("a.csv"));
    saves[0]!.reject(new Error("offline"));
    await flush();
    expect(onFailure).toHaveBeenCalledWith("save");
    expect(sync.currentId()).toBeNull();
  });

  it("CA02: a failed update reports it and the next pushes still go out", async () => {
    const { sync, update, onFailure, updates } = setup();
    sync.adopt("s1");
    sync.push(placement("p1"));
    updates[0]!.resolve(failed);
    await flush();
    sync.push(placement("p2"));
    expect(onFailure).toHaveBeenCalledWith("update");
    expect(update).toHaveBeenLastCalledWith("s1", placement("p2"));
  });

  it("CA02: a rejected update counts as a failure", async () => {
    const { sync, onFailure, updates } = setup();
    sync.adopt("s1");
    sync.push(placement("p1"));
    updates[0]!.reject(new Error("offline"));
    await flush();
    expect(onFailure).toHaveBeenCalledWith("update");
  });

  it("CA02: a successful save and a successful update are reported, so an older failure stops showing", async () => {
    const { sync, onSuccess, saves, updates } = setup();
    sync.start(entry("a.csv"));
    saves[0]!.resolve(saved("s1"));
    await flush();
    expect(onSuccess).toHaveBeenCalledTimes(1);
    sync.push(placement("p1"));
    updates[0]!.resolve(updated);
    await flush();
    expect(onSuccess).toHaveBeenCalledTimes(2);
  });

  it("a failure is not reported as a success", async () => {
    const { sync, onSuccess, saves } = setup();
    sync.start(entry("a.csv"));
    saves[0]!.resolve(failed);
    await flush();
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("a late success of an older sampling is not reported", async () => {
    const { sync, onSuccess, saves } = setup();
    sync.start(entry("a.csv"));
    sync.reset();
    saves[0]!.resolve(saved("s1"));
    await flush();
    expect(onSuccess).not.toHaveBeenCalled();
  });
});

const sample = { clientId: "c1", name: "A", status: "ok", origin: "csv", values: {}, calculated: [], location: null } as const;
const withSample = (): SamplingEntry => ({ clientKey: "key", name: "a.csv", fileName: "a.csv", propertyId: null, samples: [{ ...sample, values: {}, calculated: [] }] });
const spot = { lng: -48, lat: -10 };

describe("createSamplingSync retry", () => {
  it("resends a rewrite that failed, without resending it by itself", async () => {
    const { sync, update, updates } = setup();
    sync.adopt("s1");
    sync.push(placement("p1"));
    updates[0]!.reject(new Error("offline"));
    await flush();
    expect(update).toHaveBeenCalledTimes(1);
    sync.retry();
    expect(update.mock.calls[1]).toEqual(["s1", placement("p1")]);
  });

  it("a newer push supersedes the failed rewrite", async () => {
    const { sync, update, updates } = setup();
    sync.adopt("s1");
    sync.push(placement("p1"));
    updates[0]!.resolve(failed);
    await flush();
    sync.push(placement("p2"));
    updates[1]!.resolve(updated);
    await flush();
    sync.retry();
    expect(update).toHaveBeenCalledTimes(2);
  });

  it("CA07: saves again after a failed save, with the whole document edited meanwhile", async () => {
    const { sync, save, saves } = setup();
    sync.start(withSample());
    sync.push({ name: "a.csv", propertyId: "p1", samples: [{ ...sample, values: {}, calculated: [] }] });
    saves[0]!.resolve(failed);
    await flush();
    const latest = { name: "Renamed", propertyId: "p2", samples: [{ ...sample, values: {}, calculated: [], location: spot }] };
    sync.push(latest);
    sync.retry();
    expect(save).toHaveBeenLastCalledWith({ clientKey: "key", fileName: "a.csv", ...latest });
    saves[1]!.resolve(saved("s1"));
    await flush();
    expect(sync.currentId()).toBe("s1");
  });

  it("does nothing without a failure, or after another sampling took over", async () => {
    const { sync, save, update, saves } = setup();
    sync.retry();
    sync.start(entry("a.csv"));
    sync.retry();
    saves[0]!.resolve(failed);
    await flush();
    sync.reset();
    sync.retry();
    expect(save).toHaveBeenCalledTimes(1);
    expect(update).not.toHaveBeenCalled();
  });
});

describe("createSamplingSync size limit", () => {
  it("does not send a sampling too large for the request, and offers nothing to retry", () => {
    const { sync, save, onFailure } = setup();
    sync.start(entry("é".repeat(MAX_SAVE_BYTES / 2)));
    sync.retry();
    expect(save).not.toHaveBeenCalled();
    expect(onFailure.mock.calls).toEqual([["too-large"]]);
  });
});

describe("held import (account still loading)", () => {
  it("saves nothing until released, then saves once with the latest placement", () => {
    const { sync, save } = setup();
    sync.hold(entry("a.csv"));
    sync.push(placement("prop-1"));
    expect(save).not.toHaveBeenCalled();
    sync.release();
    sync.release();
    expect(save).toHaveBeenCalledTimes(1);
    expect(save.mock.calls[0]?.[0]).toMatchObject({ fileName: "a.csv", propertyId: "prop-1" });
  });

  it("is forgotten by a reset", () => {
    const { sync, save } = setup();
    sync.hold(entry("a.csv"));
    sync.reset();
    sync.release();
    expect(save).not.toHaveBeenCalled();
  });

  it("releasing does not resend a save that failed", async () => {
    const { sync, save, saves } = setup();
    sync.start(entry("a.csv"));
    saves[0]!.resolve(failed);
    await flush();
    sync.release();
    expect(save).toHaveBeenCalledTimes(1);
  });
});
