import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SavedSampling } from "@/server/sampling/get-sampling";
import { makeSample, makeState } from "./sampling-fixtures";
import { createQueueRegistry } from "./sampling-queue-registry";
import { createSamplingSession, SYNC_DELAY_MS, type SamplingSessionDeps } from "./sampling-sync-session";

const base = makeState([makeSample(1), makeSample(2)])!;
const T0 = new Date("2026-12-01T10:00:00Z");
/** Every value is cut to 500 characters on the way out, so only many samples pass 4 MB. */
const long = "9".repeat(500);
const filled = Object.fromEntries(Object.keys(base.samples[0]!.values).map((field) => [field, long])) as (typeof base.samples)[0]["values"];
const large = makeState(Array.from({ length: 1500 }, (_, i) => makeSample(i + 1, { values: filled })))!;
const wait = () => vi.advanceTimersByTimeAsync(SYNC_DELAY_MS);
const server: SavedSampling = {
  id: "r1",
  name: "Saved",
  fileName: null,
  propertyId: null,
  propertyName: null,
  createdAt: T0,
  updatedAt: T0,
  samples: [],
};

function setup() {
  const registry = createQueueRegistry();
  const update = vi.fn<SamplingSessionDeps["update"]>(async () => ({ ok: true, data: undefined }));
  const save = vi.fn<SamplingSessionDeps["save"]>(async () => ({ ok: true, data: { id: "n1" } }));
  const onNotice = vi.fn();
  const screen = () => {
    const session = createSamplingSession({ save, update, onNotice, onName: vi.fn(), registry });
    session.setAccount("registered", "u1");
    return session;
  };
  return { update, save, onNotice, screen };
}

type Screen = ReturnType<ReturnType<typeof setup>["screen"]>;

async function change(session: Screen, state: typeof base, phosphorus = state.samples[0]!.values.phosphorus) {
  const values = { ...state.samples[0]!.values, phosphorus };
  session.track({ state, linked: null, values, averageMode: false });
  await wait();
}

async function openTooLarge(context: ReturnType<typeof setup>) {
  const session = context.screen();
  session.open(base, null, { restoredId: "r1", name: "Saved", updatedAt: T0 });
  await change(session, large);
  return session;
}

async function reopen(context: ReturnType<typeof setup>, saved = server) {
  const next = context.screen();
  const result = await next.reload("r1", async () => ({ ok: true, data: saved }));
  if (result?.kind !== "restore") throw new Error("not restored");
  context.onNotice.mockClear();
  next.open({ samples: [...result.content.samples], selectedId: base.selectedId }, null, {
    restoredId: "r1",
    name: result.content.name,
    updatedAt: result.updatedAt,
    outdated: result.outdated,
  });
  return { next, result };
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe("a saved sampling that grew too large", () => {
  it("stays marked as unsaved, and trying again sends nothing", async () => {
    const context = setup();
    const session = await openTooLarge(context);
    session.retry();
    await wait();
    expect(session.hasUnsaved()).toBe(true);
    expect(context.update).not.toHaveBeenCalled();
    expect(context.onNotice).toHaveBeenLastCalledWith("too-large");
  });

  it("is sent normally once a later change fits", async () => {
    const context = setup();
    const session = await openTooLarge(context);
    await change(session, base, "40");
    expect(context.update).toHaveBeenCalledTimes(1);
    expect(context.update.mock.calls[0]![1].samples[0]!.values.phosphorus).toBe("40");
    expect(session.hasUnsaved()).toBe(false);
  });

  it("says its changes were not saved when it is left", async () => {
    const context = setup();
    const session = await openTooLarge(context);
    context.onNotice.mockClear();
    session.close();
    expect(context.onNotice).toHaveBeenLastCalledWith("previous-failed");
    expect(session.hasUnsaved()).toBe(true);
  });

  it("reopens with the large draft and says why it is not saved", async () => {
    const context = setup();
    (await openTooLarge(context)).close();
    const { next, result } = await reopen(context);
    expect(result.content.samples).toHaveLength(1500);
    expect(context.onNotice).toHaveBeenLastCalledWith("too-large");
    expect(next.hasUnsaved()).toBe(true);
    expect(context.update).not.toHaveBeenCalled();
  });

  it("is only given up for a newer saved version out loud", async () => {
    const context = setup();
    (await openTooLarge(context)).close();
    const { result } = await reopen(context, { ...server, updatedAt: new Date("2026-12-03T10:00:00Z") });
    expect(result.outdated).toBe(true);
    expect(context.onNotice).toHaveBeenLastCalledWith("outdated");
  });
});

describe("a new sampling too large to be created", () => {
  it("stays unsaved without looping on retry, and its loss is said when another takes over", async () => {
    const context = setup();
    const session = context.screen();
    session.open(large, null);
    session.retry();
    session.retry();
    expect(session.hasUnsaved()).toBe(true);
    expect(context.save).not.toHaveBeenCalled();
    expect(context.onNotice.mock.calls.filter(([event]) => event === "too-large")).toHaveLength(1);
    session.open(base, null, { restoredId: "r1", name: "Saved", updatedAt: T0 });
    expect(context.onNotice).toHaveBeenCalledWith("lost");
  });
});
