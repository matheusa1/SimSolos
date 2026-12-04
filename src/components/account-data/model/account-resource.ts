import { withTimeout } from "@/lib/with-timeout";
import type { AccountResult } from "@/server/account/with-account";
import { createSnapshotCell, waitFor, type SnapshotCell } from "./snapshot-cell";

/** `idle`: no account selected; `failed`: the first load of this account did not succeed (CA23). */
export type ResourceStatus = "idle" | "loading" | "ready" | "failed";

/** `loading` is true while a load is in flight, also when refreshing data already shown. */
export type ResourceSnapshot<T> = { userId: string | null; status: ResourceStatus; data: T | null; loading: boolean };

export type AccountResource<T> = {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => ResourceSnapshot<T>;
  /** Switches the account; another one (or none) drops the data kept in memory (CA08). */
  select: (userId: string | null) => void;
  /** Loads again for the selected account, e.g. to see changes made on another device (CA19, CA20); a load in flight is enough. */
  refresh: () => void;
  /** Loads again even with a load in flight, which may predate a change made outside this resource (CA21). */
  reload: () => void;
  /** Applies the result of a change; false (and ignored) when the account is no longer selected. */
  commit: (userId: string, data: T) => boolean;
  /** Resolves once no load is in flight, or after `ms` with the snapshot as it is. */
  settled: (ms: number) => Promise<ResourceSnapshot<T>>;
};

export type AccountResourceOptions<T> = { load: () => Promise<AccountResult<T>>; timeoutMs: number };

const IDLE: ResourceSnapshot<never> = { userId: null, status: "idle", data: null, loading: false };

/** A thrown error or a load past the time limit counts as a failure: never waits forever (CA23). */
function safeLoad<T>({ load, timeoutMs }: AccountResourceOptions<T>): Promise<AccountResult<T> | null> {
  const attempt = load().catch(() => null);
  return withTimeout(attempt, timeoutMs, null);
}

function afterLoad<T>(current: ResourceSnapshot<T>, result: AccountResult<T> | null): ResourceSnapshot<T> {
  if (result?.ok) return { ...current, status: "ready", data: result.data, loading: false };
  // A failed refresh keeps the data already loaded: it is still this account's.
  return { ...current, status: current.data === null ? "failed" : "ready", loading: false };
}

const loadingFrom = <T>(current: ResourceSnapshot<T>): ResourceSnapshot<T> => ({
  ...current,
  status: current.data === null ? "loading" : current.status,
  loading: true,
});

type Internals<T> = { cell: SnapshotCell<ResourceSnapshot<T>>; generation: number; options: AccountResourceOptions<T> };

/** Each load gets a ticket; only the answer of the latest one, for the same account, is kept. */
function start<T>(it: Internals<T>, next: ResourceSnapshot<T>): void {
  const ticket = ++it.generation;
  it.cell.set(next);
  void safeLoad(it.options).then((result) => ticket === it.generation && it.cell.set(afterLoad(it.cell.get(), result)));
}

function select<T>(it: Internals<T>, userId: string | null): void {
  if (userId === it.cell.get().userId) return;
  it.generation += 1;
  if (userId === null) it.cell.set(IDLE);
  else start(it, { userId, status: "loading", data: null, loading: true });
}

function refresh<T>(it: Internals<T>): void {
  const current = it.cell.get();
  if (current.userId !== null && !current.loading) start(it, loadingFrom(current));
}

function reload<T>(it: Internals<T>): void {
  const current = it.cell.get();
  if (current.userId !== null) start(it, loadingFrom(current));
}

function commit<T>(it: Internals<T>, userId: string, data: T): boolean {
  if (userId !== it.cell.get().userId) return false;
  it.generation += 1;
  it.cell.set({ userId, status: "ready", data, loading: false });
  return true;
}

/** Account data cached in memory only, keyed by user id; answers of an older request are discarded. */
export function createAccountResource<T>(options: AccountResourceOptions<T>): AccountResource<T> {
  const it: Internals<T> = { cell: createSnapshotCell<ResourceSnapshot<T>>(IDLE), generation: 0, options };
  return {
    subscribe: it.cell.subscribe,
    getSnapshot: it.cell.get,
    select: (userId) => select(it, userId),
    refresh: () => refresh(it),
    reload: () => reload(it),
    commit: (userId, data) => commit(it, userId, data),
    settled: (ms) => waitFor(it.cell, (snapshot) => !snapshot.loading, ms),
  };
}
