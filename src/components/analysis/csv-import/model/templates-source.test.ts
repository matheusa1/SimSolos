import { describe, expect, it, vi } from "vitest";
import type { SourceSession } from "@/components/account-data/model/data-source";
import type { AccountResult } from "@/server/account/with-account";
import type { ColumnMapping } from "./mapping-types";
import { sameName, type SavedMapping } from "./saved-mappings";
import { planSave } from "./saved-mappings-plan";
import { SAVED_MAPPINGS_STORAGE_KEY, createSavedMappingsStore, type StorageLike } from "./saved-mappings-store";
import { createTemplatesSource, type TemplatesPort } from "./templates-source";

const mapping: ColumnMapping = { delimiter: ";", columns: { phosphorus: { header: "P", unit: "mg/dm3" } } };
const other: ColumnMapping = { delimiter: ",", columns: {} };
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

const SETTLED = { error: null, isPending: false };
const sessions = {
  pending: { data: null, error: null, isPending: true } as SourceSession,
  absent: { ...SETTLED, data: null } as SourceSession,
  ana: { ...SETTLED, data: { user: { id: "u-ana", emailVerified: true, isAnonymous: false } } } as SourceSession,
  broken: { data: null, error: new Error("unreachable"), isPending: false } as SourceSession,
  bia: { ...SETTLED, data: { user: { id: "u-bia", emailVerified: true, isAnonymous: false } } } as SourceSession,
};

function memoryStorage(initial?: readonly SavedMapping[]): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  if (initial) data.set(SAVED_MAPPINGS_STORAGE_KEY, JSON.stringify(initial));
  return { data, getItem: (key) => data.get(key) ?? null, setItem: (key, value) => void data.set(key, value), removeItem: (key) => void data.delete(key) };
}

/** Account templates shared by every "device" built on it, answering like the Server Actions. */
function fakeAccount(initial: SavedMapping[] = []) {
  let list: readonly SavedMapping[] = initial;
  const port: TemplatesPort = {
    load: vi.fn(async () => ({ ok: true, data: [...list] }) as AccountResult<SavedMapping[]>),
    save: vi.fn(async ({ name, mapping: saved, replace }) => {
      const plan = planSave(list, name, saved, replace);
      if (plan.next) list = plan.next;
      return { ok: true, data: plan.result } as const;
    }),
    remove: vi.fn(async (name) => {
      list = list.filter((saved) => !sameName(saved.name, name));
      return { ok: true, data: undefined } as const;
    }),
  };
  return port;
}

function device(port: TemplatesPort, stored?: readonly SavedMapping[]) {
  const storage = memoryStorage(stored);
  const source = createTemplatesSource({ browser: createSavedMappingsStore(() => storage), port, timeoutMs: 1000 });
  return { source, storage };
}

const names = (source: ReturnType<typeof device>["source"]) => source.getSnapshot().savedMappings.map((saved) => saved.name);
const oldLab = [{ name: "Lab Antigo", mapping }];

describe("createTemplatesSource", () => {
  it("lists nothing while the session is unresolved", () => {
    const { source } = device(fakeAccount(), oldLab);
    source.setSession(sessions.pending);
    expect(source.getSnapshot()).toEqual({ savedMappings: [], availability: "loading", saving: false });
  });

  it("CT02/CA03: without an account the templates saved before stay and new ones go to this browser", async () => {
    const port = fakeAccount();
    const { source, storage } = device(port, oldLab);
    source.setSession(sessions.absent);
    expect(names(source)).toEqual(["Lab Antigo"]);
    expect(await source.save("Lab Novo", mapping)).toEqual({ ok: true, result: "saved" });
    expect(JSON.parse(storage.data.get(SAVED_MAPPINGS_STORAGE_KEY) ?? "[]")).toHaveLength(2);
    expect(await source.remove("Lab Novo")).toEqual({ ok: true });
    expect(names(source)).toEqual(["Lab Antigo"]);
    expect(port.load).not.toHaveBeenCalled();
    expect(port.save).not.toHaveBeenCalled();
  });

  it("CA23: an unreadable session lists this browser's templates as unverified and still saves there", async () => {
    const port = fakeAccount();
    const { source, storage } = device(port, oldLab);
    source.setSession(sessions.broken);
    expect(source.getSnapshot()).toEqual({ savedMappings: oldLab, availability: "unverified", saving: false });
    expect(await source.save("Lab Novo", mapping)).toEqual({ ok: true, result: "saved" });
    expect(JSON.parse(storage.data.get(SAVED_MAPPINGS_STORAGE_KEY) ?? "[]")).toHaveLength(2);
    expect(port.save).not.toHaveBeenCalled();
  });

  it("CT14/CA19: a template saved on one device is listed on another after it loads", async () => {
    const port = fakeAccount();
    const first = device(port).source;
    first.setSession(sessions.ana);
    await flush();
    expect(await first.save("Lab Conta", mapping)).toEqual({ ok: true, result: "saved" });
    expect(names(first)).toEqual(["Lab Conta"]);
    const second = device(port).source;
    second.setSession(sessions.ana);
    await flush();
    expect(names(second)).toEqual(["Lab Conta"]);
  });

  it("CT14/CA19: the account answers an existing name in another case like the browser does, and can replace it", async () => {
    const port = fakeAccount([{ name: "Lab Conta", mapping }]);
    const { source } = device(port);
    source.setSession(sessions.ana);
    await flush();
    expect(await source.save("lab conta", other)).toEqual({ ok: true, result: "exists" });
    expect(await source.save("lab conta", other, { replace: true })).toEqual({ ok: true, result: "saved" });
    expect(source.getSnapshot().savedMappings).toEqual([{ name: "lab conta", mapping: other }]);
  });

  it("CT14/CA19: removing on one device is seen on the other after a refresh", async () => {
    const port = fakeAccount([{ name: "Lab Conta", mapping }]);
    const first = device(port).source;
    const second = device(port).source;
    first.setSession(sessions.ana);
    second.setSession(sessions.ana);
    await flush();
    expect(await first.remove("Lab Conta")).toEqual({ ok: true });
    expect(names(first)).toEqual([]);
    second.refresh();
    await flush();
    expect(names(second)).toEqual([]);
  });

  it("CA19: account templates never touch the browser storage", async () => {
    const { source, storage } = device(fakeAccount(), oldLab);
    source.setSession(sessions.ana);
    await flush();
    expect(names(source)).toEqual([]);
    await source.save("Lab Conta", mapping);
    expect(JSON.parse(storage.data.get(SAVED_MAPPINGS_STORAGE_KEY) ?? "[]")).toEqual(oldLab);
  });

  it("CA08: signing out or switching accounts hides the templates of the previous account", async () => {
    const port = fakeAccount([{ name: "Lab Conta", mapping }]);
    const { source } = device(port, oldLab);
    source.setSession(sessions.ana);
    await flush();
    source.setSession(sessions.bia);
    expect(names(source)).toEqual([]);
    source.setSession(sessions.absent);
    expect(names(source)).toEqual(["Lab Antigo"]);
  });

  it("CA23: a failed save is reported, changes nothing and reloads the account list", async () => {
    const port = fakeAccount([{ name: "Lab Conta", mapping }]);
    port.save = vi.fn(async () => ({ ok: false, reason: "unavailable" }) as const);
    const { source } = device(port);
    source.setSession(sessions.ana);
    await flush();
    expect(await source.save("Outro", mapping)).toEqual({ ok: false, reason: "unavailable" });
    expect(names(source)).toEqual(["Lab Conta"]);
    expect(port.load).toHaveBeenCalledTimes(2);
  });

  it("CA23: a failed removal keeps the template listed", async () => {
    const port = fakeAccount([{ name: "Lab Conta", mapping }]);
    port.remove = vi.fn(async () => ({ ok: false, reason: "unavailable" }) as const);
    const { source } = device(port);
    source.setSession(sessions.ana);
    await flush();
    expect(await source.remove("Lab Conta")).toEqual({ ok: false, reason: "unavailable" });
    expect(names(source)).toEqual(["Lab Conta"]);
  });

  it("CA23: reports the account templates as unavailable when they cannot be loaded", async () => {
    const port = fakeAccount();
    port.load = vi.fn(async () => ({ ok: false, reason: "unavailable" }) as const);
    const { source } = device(port, oldLab);
    source.setSession(sessions.ana);
    await flush();
    expect(source.getSnapshot()).toEqual({ savedMappings: [], availability: "unavailable", saving: false });
    expect(await source.save("Lab", mapping)).toEqual({ ok: false, reason: "unavailable" });
  });

  it("CA23: a change refused after a failed load loads the account again, so retrying can work", async () => {
    const port = fakeAccount();
    port.load = vi.fn(async () => ({ ok: false, reason: "unavailable" }) as const);
    const { source } = device(port);
    source.setSession(sessions.ana);
    await flush();
    await source.save("Lab", mapping);
    expect(port.load).toHaveBeenCalledTimes(2);
    expect(port.save).not.toHaveBeenCalled();
  });

  it("ignores a repeated submit while saving", async () => {
    const { source } = device(fakeAccount());
    source.setSession(sessions.ana);
    await flush();
    const first = source.save("Lab", mapping);
    expect(source.getSnapshot().saving).toBe(true);
    expect(await source.save("Lab", mapping)).toEqual({ ok: false, reason: "busy" });
    expect(await first).toEqual({ ok: true, result: "saved" });
    expect(source.getSnapshot().saving).toBe(false);
  });
});
