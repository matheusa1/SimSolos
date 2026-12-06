import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SavedSampling } from "@/server/sampling/get-sampling";
import { makeSample, makeState } from "./sampling-fixtures";
import { createQueueRegistry, forgetSampling } from "./sampling-queue-registry";
import { createSamplingSession, SYNC_DELAY_MS } from "./sampling-sync-session";
import type { SamplingSessionDeps } from "./sampling-sync-session";

const base = makeState([makeSample(1), makeSample(2)])!;
const edited = { ...base.samples[0]!.values, phosphorus: "99" };
const T0 = new Date("2026-12-01T10:00:00Z");
const LATER = new Date("2026-12-02T10:00:00Z");
const OK = { ok: true, data: { updatedAt: T0 } } as const;
const FAIL = { ok: false, reason: "unavailable" } as const;
const wait = () => vi.advanceTimersByTimeAsync(SYNC_DELAY_MS);

const saved = (phosphorus: string, updatedAt = T0): SavedSampling => ({
  id: "r1",
  name: "Server",
  fileName: null,
  propertyId: null,
  propertyName: null,
  createdAt: T0,
  updatedAt,
  samples: [{ position: 0, clientId: "sample-1", name: "A", status: "ok", origin: "csv", values: { phosphorus }, calculated: [], location: null }],
});
const loads = (data: SavedSampling) => vi.fn(async () => ({ ok: true as const, data }));

function setup() {
  const registry = createQueueRegistry();
  const update = vi.fn<SamplingSessionDeps["update"]>(async () => OK);
  const save = vi.fn<SamplingSessionDeps["save"]>(async () => ({ ok: true, data: { id: "new", updatedAt: T0 } }));
  const screen = (userId = "u1") => {
    const onNotice = vi.fn();
    const session = createSamplingSession({ save, update, onNotice, onName: vi.fn(), registry });
    session.setAccount("registered", userId);
    return { session, onNotice };
  };
  return { registry, save, update, screen };
}

type Screen = ReturnType<ReturnType<typeof setup>["screen"]>;

const type = ({ session }: Screen) => {
  session.track({ state: base, linked: null, values: edited, averageMode: false });
  session.flush();
};
/** Opens the saved sampling and types on it. */
function openAndType(screen: Screen) {
  screen.session.open(base, null, { restoredId: "r1", name: "Saved", updatedAt: T0 });
  type(screen);
}
const shown = async ({ session }: Screen, load = loads(saved("1"))) => {
  const result = await session.reload("r1", load);
  return result?.kind === "restore" ? result : null;
};
const phosphorusOf = (result: Awaited<ReturnType<typeof shown>>) => result?.content.samples[0]!.values.phosphorus;
const deferred = () => {
  let finish = () => {};
  const call = () => new Promise<typeof OK>((resolve) => (finish = () => resolve(OK)));
  return { call, finish: () => finish() };
};

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe("restoring a saved sampling", () => {
  it("CA09: reads the server instead of what the address brought (router cache)", async () => {
    const { screen } = setup();
    const load = loads(saved("7"));
    const result = await shown(screen(), load);
    expect(load).toHaveBeenCalledWith("r1");
    expect(phosphorusOf(result)).toBe("7");
    expect(result).toMatchObject({ content: { name: "Server" }, updatedAt: T0, outdated: false });
  });

  it("CA09: once saved, the server wins at once, with no time window", async () => {
    const { screen } = setup();
    openAndType(screen());
    await wait();
    expect(phosphorusOf(await shown(screen(), loads(saved("5", LATER))))).toBe("5");
  });

  it("CA09: waits for the send in flight before reading", async () => {
    const { update, screen } = setup();
    const first = deferred();
    update.mockImplementationOnce(first.call);
    openAndType(screen());
    const load = loads(saved("99"));
    const pending = shown(screen(), load);
    await wait();
    expect(load).not.toHaveBeenCalled();
    first.finish();
    expect(phosphorusOf(await pending)).toBe("99");
    expect(update).toHaveBeenCalledTimes(1);
  });

  it("CA14: a pending failure keeps the local content, with the retry, and nothing is lost", async () => {
    const { update, screen } = setup();
    update.mockResolvedValue(FAIL);
    openAndType(screen());
    await wait();
    const next = screen();
    const result = (await shown(next))!;
    expect(phosphorusOf(result)).toBe("99");
    next.session.open(base, null, { restoredId: "r1", name: "Saved", updatedAt: result.updatedAt });
    expect(next.onNotice).toHaveBeenLastCalledWith("failed");
    update.mockResolvedValue(OK);
    next.session.retry();
    await wait();
    expect(update.mock.lastCall![1].samples[0]!.values.phosphorus).toBe("99");
    expect(next.session.hasUnsaved()).toBe(false);
  });

  it("a server newer than the copy's base wins, is announced and the copy is never sent", async () => {
    const { update, screen } = setup();
    update.mockResolvedValue(FAIL);
    openAndType(screen());
    await wait();
    const next = screen();
    const result = (await shown(next, loads(saved("5", LATER))))!;
    expect(result.outdated).toBe(true);
    expect(phosphorusOf(result)).toBe("5");
    next.session.open(base, null, { restoredId: "r1", name: "Server", updatedAt: LATER, outdated: true });
    expect(next.onNotice).toHaveBeenLastCalledWith("outdated");
    update.mockClear();
    next.session.retry();
    await wait();
    expect(update).not.toHaveBeenCalled();
    expect(next.session.hasUnsaved()).toBe(false);
  });

  it("the base follows each write that went through", async () => {
    const { update, screen } = setup();
    const current = screen();
    update.mockResolvedValueOnce({ ok: true, data: { updatedAt: LATER } }).mockResolvedValue(FAIL);
    openAndType(current);
    await wait();
    current.session.rename("Renamed");
    await wait();
    expect(await shown(screen(), loads(saved("5", LATER)))).toMatchObject({ outdated: false, content: { name: "Renamed" } });
  });

  it("a read that fails restores nothing and keeps what is pending", async () => {
    const { update, screen } = setup();
    update.mockResolvedValue(FAIL);
    openAndType(screen());
    await wait();
    const next = screen();
    const offline = vi.fn(async () => Promise.reject(new Error("offline")));
    expect(await next.session.reload("r1", offline)).toEqual({ kind: "unavailable" });
    expect(next.session.hasUnsaved()).toBe(true);
  });

  it("CA11: a sampling that is gone is forgotten, so leaving the page asks nothing", async () => {
    const { update, screen } = setup();
    update.mockResolvedValue(FAIL);
    openAndType(screen());
    await wait();
    const next = screen();
    expect(await next.session.reload("r1", async () => ({ ok: false, reason: "notFound" }))).toEqual({ kind: "unavailable" });
    expect(next.session.hasUnsaved()).toBe(false);
  });

  it("is dropped when the screen takes another sampling meanwhile", async () => {
    const current = setup().screen();
    const pending = current.session.reload("r1", loads(saved("5")));
    current.session.open(base, null, { fileName: "a.csv" });
    expect(await pending).toBeNull();
  });
});

describe("deleting the sampling still open on screen", () => {
  it("CA11: warns it was deleted and sends nothing else", async () => {
    const { registry, save, update, screen } = setup();
    const current = screen();
    openAndType(current);
    await wait();
    update.mockClear();
    forgetSampling(registry, "r1");
    expect(current.onNotice).toHaveBeenLastCalledWith("not-found");
    current.session.rename("Renamed");
    current.session.retry();
    await wait();
    expect(update).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
    expect(current.session.hasUnsaved()).toBe(false);
  });

  it("CA11: a send in flight when it is deleted does not undo the warning", async () => {
    const { registry, update, screen } = setup();
    const first = deferred();
    update.mockImplementationOnce(first.call);
    const current = screen();
    openAndType(current);
    current.session.rename("Renamed");
    forgetSampling(registry, "r1");
    first.finish();
    await wait();
    expect(current.onNotice).toHaveBeenLastCalledWith("not-found");
    expect(update).toHaveBeenCalledTimes(1);
  });

  it("CA11: says nothing when the deleted one is not on screen", async () => {
    const { registry, screen } = setup();
    const current = screen();
    openAndType(current);
    await wait();
    current.session.close();
    current.onNotice.mockClear();
    forgetSampling(registry, "r1");
    expect(current.onNotice).not.toHaveBeenCalled();
  });
});

describe("queues nobody can reach", () => {
  it("CA11: a sampling deleted from the history is forgotten", async () => {
    const { registry, update, screen } = setup();
    update.mockResolvedValue(FAIL);
    const current = screen();
    openAndType(current);
    await wait();
    forgetSampling(registry, "r1");
    expect(current.session.hasUnsaved()).toBe(false);
  });

  it("a creation that failed on a screen left behind is reported as lost and dropped", async () => {
    const { save, screen } = setup();
    save.mockResolvedValue(FAIL);
    screen().session.createManual(base, null);
    await wait();
    const next = screen();
    expect(next.onNotice).toHaveBeenLastCalledWith("lost");
    expect(next.session.hasUnsaved()).toBe(false);
  });

  it("one still in flight when the screen changed is tried once more, then reported", async () => {
    const { save, screen } = setup();
    let fail = () => {};
    save.mockImplementationOnce(() => new Promise((resolve) => (fail = () => resolve(FAIL)))).mockResolvedValue(FAIL);
    screen().session.createManual(base, null);
    const next = screen();
    fail();
    await wait();
    expect(save).toHaveBeenCalledTimes(2);
    expect(next.onNotice).toHaveBeenLastCalledWith("lost");
    expect(next.session.hasUnsaved()).toBe(false);
  });

  it("the same for a sampling closed on this screen", async () => {
    const { save, screen } = setup();
    save.mockResolvedValue(FAIL);
    const current = screen();
    current.session.createManual(base, null);
    await wait();
    current.session.close();
    await wait();
    expect(current.onNotice).toHaveBeenLastCalledWith("lost");
    expect(current.session.hasUnsaved()).toBe(false);
  });
});

describe("another account", () => {
  async function failed() {
    const context = setup();
    context.update.mockResolvedValue(FAIL);
    const first = context.screen("u1");
    openAndType(first);
    await wait();
    context.update.mockClear().mockResolvedValue(OK);
    return { ...context, first };
  }

  it("every write says whose it is", async () => {
    const { save, update, screen } = setup();
    screen("u1").session.createManual(base, null);
    openAndType(screen("u1"));
    await wait();
    expect(save.mock.lastCall![1]).toBe("u1");
    expect(update.mock.lastCall![2]).toBe("u1");
  });

  it("never gets what the previous one left pending", async () => {
    const { update, screen } = await failed();
    const other = screen("u2");
    expect(other.session.hasUnsaved()).toBe(false);
    expect(phosphorusOf(await shown(other))).toBe("1");
    other.session.retry();
    await wait();
    expect(update).not.toHaveBeenCalled();
  });

  it("switching on the same screen stops saving what is on it", async () => {
    const { update, first } = await failed();
    first.session.setAccount("registered", "u2");
    expect(first.onNotice).toHaveBeenLastCalledWith("detached");
    type(first);
    first.session.retry();
    await wait();
    expect(update).not.toHaveBeenCalled();
    expect(first.session.hasUnsaved()).toBe(false);
  });
});
