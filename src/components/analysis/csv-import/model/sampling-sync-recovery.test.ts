import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeSample, makeState } from "./sampling-fixtures";
import type { SamplingSyncDeps } from "./sampling-sync-queue";
import { createSamplingSession, SYNC_DELAY_MS } from "./sampling-sync-session";

const base = makeState([makeSample(1)])!;
const farm = { id: "p1", name: "Farm" };
const typed = (phosphorus: string, linked: typeof farm | null = null) => ({
  state: base,
  linked,
  values: { ...base.samples[0]!.values, phosphorus },
  averageMode: false,
});
const unavailable = { ok: false, reason: "unavailable" } as const;
const noProperty = { ok: false, reason: "propertyNotFound" } as const;
const wait = () => vi.advanceTimersByTimeAsync(SYNC_DELAY_MS);

function setup() {
  const save = vi.fn<SamplingSyncDeps["save"]>(async () => ({ ok: true, data: { id: "s1" } }));
  const update = vi.fn<SamplingSyncDeps["update"]>(async () => ({ ok: true, data: undefined }));
  const onNotice = vi.fn();
  const session = createSamplingSession({ save, update, onNotice, onName: vi.fn() });
  session.setAccount("registered");
  const open = (id = "r1") => session.open(base, null, { restoredId: id, name: "Saved" });
  return { session, save, update, onNotice, open };
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe("a linked property that is gone", () => {
  it("is reported apart, and changing the link saves again", async () => {
    const { session, update, onNotice, open } = setup();
    open();
    update.mockResolvedValueOnce(noProperty);
    session.track(typed("1", farm));
    await wait();
    expect(onNotice).toHaveBeenLastCalledWith("property");
    session.track(typed("1"));
    await wait();
    expect(update).toHaveBeenCalledTimes(2);
    expect(onNotice).toHaveBeenLastCalledWith("saved");
  });

  it("on creation, removing the link creates the sampling", async () => {
    const { session, save } = setup();
    save.mockResolvedValueOnce(noProperty);
    session.open(base, farm);
    await wait();
    session.track(typed("1"));
    await wait();
    expect(save).toHaveBeenCalledTimes(2);
    expect(save.mock.calls[1]![0].propertyId).toBeNull();
  });
});

describe("a closed sampling whose send fails", () => {
  it("tries once more and says nothing if it goes through", async () => {
    const { session, update, onNotice, open } = setup();
    open();
    update.mockResolvedValueOnce(unavailable);
    session.track(typed("1"));
    session.close();
    await wait();
    expect(update).toHaveBeenCalledTimes(2);
    expect(onNotice).toHaveBeenLastCalledWith("reset");
    expect(session.hasUnsaved()).toBe(false);
  });

  it("warns that the previous sampling was not saved when it fails again", async () => {
    const { session, update, onNotice, open } = setup();
    open();
    update.mockResolvedValue(unavailable);
    session.track(typed("1"));
    open("r2");
    await wait();
    expect(update.mock.calls.map(([id]) => id)).toEqual(["r1", "r1"]);
    expect(onNotice).toHaveBeenLastCalledWith("previous-failed");
    expect(session.hasUnsaved()).toBe(true);
  });
});

describe("reopening a sampling still being sent", () => {
  it("reuses its queue, so two rewrites of it never overlap", async () => {
    const { session, update, open } = setup();
    let finish!: () => void;
    update.mockImplementationOnce(() => new Promise((resolve) => (finish = () => resolve({ ok: true, data: undefined }))));
    open();
    session.track(typed("1"));
    session.close();
    open();
    session.track(typed("2"));
    await wait();
    expect(update).toHaveBeenCalledTimes(1);
    finish();
    await wait();
    expect(update).toHaveBeenCalledTimes(2);
  });
});

describe("account lost and back", () => {
  it("warns that the sampling on screen is no longer saved", () => {
    const { session, onNotice, open } = setup();
    open();
    session.setAccount("anonymous");
    session.setAccount("registered");
    expect(onNotice).toHaveBeenLastCalledWith("detached");
  });
});

describe("unsaved changes (page leave warning)", () => {
  it("covers pending, in flight and failed, and nothing once saved", async () => {
    const { session, update, open } = setup();
    open();
    expect(session.hasUnsaved()).toBe(false);
    update.mockResolvedValueOnce(unavailable);
    session.track(typed("1"));
    expect(session.hasUnsaved()).toBe(true);
    session.flush();
    expect(session.hasUnsaved()).toBe(true);
    await wait();
    expect(session.hasUnsaved()).toBe(true);
    session.retry();
    await wait();
    expect(session.hasUnsaved()).toBe(false);
  });

  it("is false for a visitor", () => {
    const { session, open } = setup();
    session.setAccount("anonymous");
    open();
    session.track(typed("1"));
    expect(session.hasUnsaved()).toBe(false);
  });
});
