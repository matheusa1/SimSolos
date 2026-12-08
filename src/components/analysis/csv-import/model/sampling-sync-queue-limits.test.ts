import { describe, expect, it, vi } from "vitest";
import type { SamplingDocument, SamplingEntry, SamplingSampleEntry } from "@/server/sampling/types";
import { createSamplingSync, MAX_SAVE_BYTES, type SamplingSyncDeps } from "./sampling-sync-queue";

const document = (name: string): SamplingDocument => ({ name, propertyId: null, samples: [] as SamplingSampleEntry[] });
const entry = (name: string): SamplingEntry => ({ clientKey: "key", fileName: null, ...document(name) });
const huge = "x".repeat(MAX_SAVE_BYTES);
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function setup(updateResult: Awaited<ReturnType<SamplingSyncDeps["update"]>> = { ok: true, data: undefined }) {
  const save = vi.fn<SamplingSyncDeps["save"]>(async () => ({ ok: true, data: { id: "s1" } }));
  const update = vi.fn<SamplingSyncDeps["update"]>(async () => updateResult);
  const onFailure = vi.fn();
  const sync = createSamplingSync({ save, update, onFailure, onSuccess: vi.fn() });
  return { sync, save, update, onFailure };
}

describe("a sampling deleted elsewhere", () => {
  it("CA11: reports it, never recreates it and stops sending", async () => {
    const { sync, save, update, onFailure } = setup({ ok: false, reason: "notFound" });
    sync.adopt("s1");
    sync.push(document("a"));
    sync.push(document("b"));
    await flush();
    sync.push(document("c"));
    sync.retry();
    await flush();
    expect(onFailure.mock.calls).toEqual([["not-found"]]);
    expect(update).toHaveBeenCalledTimes(1);
    expect(save).not.toHaveBeenCalled();
  });
});

describe("size limit on rewrites", () => {
  it("does not send a rewrite too large, offers no retry and sends a later one that fits", async () => {
    const { sync, update, onFailure } = setup();
    sync.adopt("s1");
    sync.push(document(huge));
    sync.retry();
    expect(update).not.toHaveBeenCalled();
    expect(onFailure.mock.calls).toEqual([["too-large"]]);
    sync.push(document("small"));
    expect(update).toHaveBeenCalledWith("s1", document("small"));
  });

  it("CA07: a sampling too large to be created is saved once it fits", () => {
    const { sync, save } = setup();
    sync.start(entry(huge));
    sync.push(document(`${huge}y`));
    expect(save).not.toHaveBeenCalled();
    sync.push(document("small"));
    expect(save).toHaveBeenCalledWith(entry("small"));
  });
});
