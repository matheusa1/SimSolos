import { describe, expect, it, vi } from "vitest";
import type { SourceSession } from "@/components/account-data/model/data-source";
import type { InterpretationOverrides } from "@/reference-data";
import type { AccountResult } from "@/server/account/with-account";
import { createOverridesSource, type RuleBoundsPort } from "./overrides-source";
import { OVERRIDES_STORAGE_KEY, createOverridesStore, type StorageLike } from "./store";

type Result = AccountResult<InterpretationOverrides>;

const PH = [4.5, 5, 5.5, 6];
const K = [0.05, 0.12, 0.21, 0.45];
const SHORT_MS = 20;

const SETTLED = { error: null, isPending: false };
const sessions = {
  pending: { data: null, error: null, isPending: true } as SourceSession,
  absent: { ...SETTLED, data: null } as SourceSession,
  anonymous: { ...SETTLED, data: { user: { id: "anon", isAnonymous: true } } } as SourceSession,
  ana: { ...SETTLED, data: { user: { id: "u-ana", emailVerified: true, isAnonymous: false } } } as SourceSession,
  broken: { data: null, error: new Error("unreachable"), isPending: false } as SourceSession,
};

function memoryStorage(initial: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => void (data[key] = value),
    removeItem: (key) => void delete data[key],
  };
}

/** An account that keeps its bounds in memory, answering like the server actions. */
function fakeAccount(initial: InterpretationOverrides = {}) {
  let bounds = { ...initial };
  const ok = async (): Promise<Result> => ({ ok: true, data: { ...bounds } });
  const port: RuleBoundsPort = {
    load: vi.fn(ok),
    saveTable: vi.fn(async (changes) => {
      for (const change of changes) {
        bounds = Object.fromEntries(Object.entries(bounds).filter(([id]) => id !== change.ruleId));
        if (change.kind === "save") bounds = { ...bounds, [change.ruleId]: [...change.bounds] };
      }
      return ok();
    }),
    restoreAll: vi.fn(async () => ((bounds = {}), ok())),
  };
  return port;
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function setup(port: RuleBoundsPort = fakeAccount(), stored: Record<string, string> = {}) {
  const storage = memoryStorage(stored);
  const source = createOverridesSource({ browser: createOverridesStore(() => storage), port, timeoutMs: 1000 });
  return { source, storage, port };
}

const storedPh = { [OVERRIDES_STORAGE_KEY]: JSON.stringify({ "ph-cacl2": PH }) };

describe("createOverridesSource", () => {
  it("shows nothing customized while the session is unresolved", () => {
    const { source } = setup(fakeAccount(), storedPh);
    source.setSession(sessions.pending);
    expect(source.getSnapshot()).toEqual({ overrides: {}, availability: "loading", saving: false });
  });

  it("CA03: an anonymous visitor keeps the bounds already saved in this browser, under the same key", () => {
    const { source } = setup(fakeAccount(), storedPh);
    source.setSession(sessions.anonymous);
    expect(source.getSnapshot()).toEqual({ overrides: { "ph-cacl2": PH }, availability: "ready", saving: false });
  });

  it("CA23: an unreadable session shows this browser's bounds as unverified and still allows changes there", async () => {
    const { source, storage, port } = setup(fakeAccount(), storedPh);
    source.setSession(sessions.broken);
    expect(source.getSnapshot()).toEqual({ overrides: { "ph-cacl2": PH }, availability: "unverified", saving: false });
    expect(await source.apply([{ ruleId: "potassium", kind: "save", bounds: K }])).toEqual({ ok: true });
    expect(JSON.parse(storage.data[OVERRIDES_STORAGE_KEY] ?? "null")).toEqual({ "ph-cacl2": PH, potassium: K });
    expect(port.load).not.toHaveBeenCalled();
  });

  it("CA03: changes made without an account go to this browser only", async () => {
    const { source, storage, port } = setup();
    source.setSession(sessions.absent);
    expect(await source.apply([{ ruleId: "potassium", kind: "save", bounds: K }])).toEqual({ ok: true });
    expect(JSON.parse(storage.data[OVERRIDES_STORAGE_KEY] ?? "null")).toEqual({ potassium: K });
    expect(port.saveTable).not.toHaveBeenCalled();
    expect(port.load).not.toHaveBeenCalled();
  });

  it("CA20: a registered user sees the account bounds, never the browser ones", async () => {
    const { source } = setup(fakeAccount({ potassium: K }), storedPh);
    source.setSession(sessions.ana);
    expect(source.getSnapshot()).toMatchObject({ overrides: {}, availability: "loading" });
    await flush();
    expect(source.getSnapshot()).toEqual({ overrides: { potassium: K }, availability: "ready", saving: false });
  });

  it("CA20: changes of a registered user are saved in the account, leaving the browser untouched", async () => {
    const { source, storage, port } = setup(fakeAccount(), storedPh);
    source.setSession(sessions.ana);
    await flush();
    const changes = [
      { ruleId: "potassium", kind: "save", bounds: K },
      { ruleId: "ph-cacl2", kind: "restore" },
    ] as const;
    expect(await source.apply(changes)).toEqual({ ok: true });
    expect(port.saveTable).toHaveBeenCalledTimes(1);
    expect(port.saveTable).toHaveBeenCalledWith(changes);
    expect(source.getSnapshot().overrides).toEqual({ potassium: K });
    expect(storage.data).toEqual(storedPh);
  });

  it("CA20: restoring all clears the account bounds", async () => {
    const { source } = setup(fakeAccount({ potassium: K }));
    source.setSession(sessions.ana);
    await flush();
    expect(await source.restoreAll()).toEqual({ ok: true });
    expect(source.getSnapshot().overrides).toEqual({});
  });

  it("CA08: signing out drops the account bounds and shows the browser ones again", async () => {
    const { source } = setup(fakeAccount({ potassium: K }), storedPh);
    source.setSession(sessions.ana);
    await flush();
    source.setSession(sessions.absent);
    expect(source.getSnapshot().overrides).toEqual({ "ph-cacl2": PH });
  });

  it("CA23: a failed table save is reported as a whole and reloads the account state", async () => {
    const port = fakeAccount({ potassium: K });
    port.saveTable = vi.fn(async () => ({ ok: false, reason: "unavailable" }) as Result);
    const { source } = setup(port);
    source.setSession(sessions.ana);
    await flush();
    const outcome = await source.apply([
      { ruleId: "potassium", kind: "save", bounds: K },
      { ruleId: "ph-cacl2", kind: "restore" },
    ]);
    expect(outcome).toEqual({ ok: false, reason: "unavailable" });
    expect(port.saveTable).toHaveBeenCalledTimes(1);
    expect(port.load).toHaveBeenCalledTimes(2);
    expect(source.getSnapshot().overrides).toEqual({ potassium: K });
  });

  it("does not change anything before the account bounds are loaded", async () => {
    const port = fakeAccount();
    port.load = vi.fn(() => new Promise<Result>(() => undefined));
    const { source } = setup(port);
    source.setSession(sessions.pending);
    expect(await source.restoreAll()).toEqual({ ok: false, reason: "notReady" });
    source.setSession(sessions.ana);
    expect(await source.restoreAll()).toEqual({ ok: false, reason: "notReady" });
    expect(port.restoreAll).not.toHaveBeenCalled();
  });

  it("CA23: reports the account bounds as unavailable when they cannot be loaded", async () => {
    const port = fakeAccount();
    port.load = vi.fn(async () => ({ ok: false, reason: "unavailable" }) as Result);
    const { source } = setup(port, storedPh);
    source.setSession(sessions.ana);
    await flush();
    expect(source.getSnapshot()).toEqual({ overrides: {}, availability: "unavailable", saving: false });
  });

  it("ignores a repeated submit while saving and shows that it is saving", async () => {
    const { source } = setup();
    source.setSession(sessions.ana);
    await flush();
    const first = source.restoreAll();
    expect(source.getSnapshot().saving).toBe(true);
    expect(await source.restoreAll()).toEqual({ ok: false, reason: "busy" });
    await first;
    expect(source.getSnapshot().saving).toBe(false);
  });

  it("CA19/CA20: refresh reloads the account bounds changed on another device", async () => {
    const { source, port } = setup();
    source.setSession(sessions.ana);
    await flush();
    await port.saveTable([{ ruleId: "potassium", kind: "save", bounds: K }]);
    source.refresh();
    await flush();
    expect(source.getSnapshot().overrides).toEqual({ potassium: K });
  });

  it("keeps the snapshot stable until something changes", async () => {
    const { source } = setup();
    source.setSession(sessions.absent);
    expect(source.getSnapshot()).toBe(source.getSnapshot());
  });
});

describe("prepare", () => {
  it("CA20: waits for the session and the account bounds before an interpretation", async () => {
    const { source } = setup(fakeAccount({ potassium: K }), storedPh);
    source.setSession(sessions.pending);
    const prepared = source.prepare(1000);
    source.setSession(sessions.ana);
    expect(await prepared).toEqual({ overrides: { potassium: K }, skipHistory: false, warning: null, expectedUserId: "u-ana" });
  });

  it("CA03: interprets an anonymous visitor with the browser bounds", async () => {
    const { source } = setup(fakeAccount(), storedPh);
    source.setSession(sessions.anonymous);
    expect(await source.prepare(1000)).toEqual({ overrides: { "ph-cacl2": PH }, skipHistory: false, warning: null, expectedUserId: null });
  });

  it("CA23: never waits forever for a session: past the limit it uses the browser bounds without saving", async () => {
    const { source } = setup(fakeAccount(), storedPh);
    source.setSession(sessions.pending);
    expect(await source.prepare(SHORT_MS)).toEqual({
      overrides: { "ph-cacl2": PH },
      skipHistory: true,
      warning: "sessionUnknown",
      expectedUserId: null,
    });
  });

  it("CA23: an unreadable session interprets with the browser bounds, warns and does not save", async () => {
    const { source } = setup(fakeAccount(), storedPh);
    source.setSession(sessions.broken);
    expect(await source.prepare(1000)).toMatchObject({ overrides: { "ph-cacl2": PH }, skipHistory: true, warning: "sessionUnknown" });
  });

  it("CA23: account bounds that cannot be loaded give the default rules, a warning and no saving", async () => {
    const port = fakeAccount({ potassium: K });
    port.load = vi.fn(() => new Promise<Result>(() => undefined));
    const { source } = setup(port, storedPh);
    source.setSession(sessions.ana);
    expect(await source.prepare(SHORT_MS)).toMatchObject({ overrides: {}, skipHistory: true, warning: "accountUnavailable" });
  });
});
