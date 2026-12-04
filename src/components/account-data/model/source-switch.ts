import type { AccountResult } from "@/server/account/with-account";
import { createAccountResource, type AccountResource, type ResourceSnapshot } from "./account-resource";
import { INITIAL_DATA_SOURCE, nextDataSource, type DataSource, type SourceSession } from "./data-source";
import { createMutationGuard, type MutationFailed, type MutationGuard } from "./mutation-outcome";
import { createSnapshotCell, type SnapshotCell } from "./snapshot-cell";

/** Everything a view of the active source is computed from; each part is an immutable snapshot. */
export type SourceParts<T> = { source: DataSource; account: ResourceSnapshot<T>; saving: boolean };

export type SourceSwitch<T> = {
  source: SnapshotCell<DataSource>;
  account: AccountResource<T>;
  /** Follows the session: another account (or none) drops the account data from memory (CA08). */
  setSession: (session: SourceSession) => void;
  /**
   * Runs a change of the account currently loaded, one at a time. Without one it answers `notReady`,
   * or `unavailable` when its load failed, loading it again so that a retry can work (CA23).
   */
  runForAccount: <O extends { ok: true }>(change: (userId: string) => Promise<O | MutationFailed>) => Promise<O | MutationFailed>;
  /** Runs a change of the active source, one at a time. */
  guard: MutationGuard;
  parts: () => SourceParts<T>;
  subscribe: (listener: () => void) => () => void;
};

function subscribeAll(cells: readonly Pick<SnapshotCell<unknown>, "subscribe">[], listener: () => void) {
  const unsubscribes = cells.map((cell) => cell.subscribe(listener));
  return () => unsubscribes.forEach((unsubscribe) => unsubscribe());
}

type SwitchCells = { source: SnapshotCell<DataSource>; account: Pick<AccountResource<unknown>, "getSnapshot" | "refresh"> };

/** The id of the account whose data is loaded and active, if any. */
export function loadedAccount<T>({ source, account }: Pick<SourceParts<T>, "source" | "account">): string | null {
  if (source.kind !== "account" || account.userId !== source.userId || account.status !== "ready") return null;
  return source.userId;
}

/** Why a change cannot run without the account data loaded. */
function refusal({ source, account }: Pick<SwitchCells, "source" | "account">): MutationFailed {
  const current = account.getSnapshot();
  const failed = source.get().kind === "account" && current.status === "failed";
  if (!failed) return { ok: false, reason: "notReady" };
  account.refresh();
  return { ok: false, reason: "unavailable" };
}

/** Which data source is active (browser or account) and the account data cache behind it. */
export function createSourceSwitch<T>(options: { load: () => Promise<AccountResult<T>>; timeoutMs: number }): SourceSwitch<T> {
  const source = createSnapshotCell<DataSource>(INITIAL_DATA_SOURCE);
  const account = createAccountResource(options);
  const saving = createSnapshotCell(false);
  const guard = createMutationGuard(saving.set);
  const parts = () => ({ source: source.get(), account: account.getSnapshot(), saving: saving.get() });
  const setSession = (session: SourceSession) => {
    const next = nextDataSource(source.get(), session);
    source.set(next);
    account.select(next.kind === "account" ? next.userId : null);
  };
  const runForAccount = <O extends { ok: true }>(change: (userId: string) => Promise<O | MutationFailed>) => {
    const userId = loadedAccount(parts());
    if (userId === null) return Promise.resolve(refusal({ source, account }));
    return guard.run(() => change(userId));
  };
  const subscribe = (listener: () => void) => subscribeAll([source, account, saving], listener);
  return { source, account, setSession, runForAccount, guard, parts, subscribe };
}

/** `unverified`: the session could not be read, so this browser's data is shown (and changed) without certainty (CA23). */
export type Availability = "loading" | "ready" | "unverified" | "unavailable";

/** Whether changes may be made: always this browser's when the session is unverified. */
export const allowsChanges = (availability: Availability): boolean => availability === "ready" || availability === "unverified";

/**
 * What the active source shows: the browser data for a visitor, the account data once loaded;
 * `empty` while the session or the account data is loading or when the account one failed (CA23).
 */
export function activeData<T>({ source, account }: SourceParts<T>, browser: T | null, empty: T): { data: T; availability: Availability } {
  if (source.kind === "browser") return { data: browser ?? empty, availability: source.confirmed ? "ready" : "unverified" };
  if (source.kind === "account" && account.status === "ready") return { data: account.data ?? empty, availability: "ready" };
  const failed = source.kind === "account" && account.status === "failed";
  return { data: empty, availability: failed ? "unavailable" : "loading" };
}

/** Subscribes to the switch and to the browser store at once. */
export function subscribeWithBrowser<T>(switcher: SourceSwitch<T>, browser: Pick<SnapshotCell<unknown>, "subscribe">) {
  return (listener: () => void) => subscribeAll([switcher, browser], listener);
}

/** Recomputes only when one of the parts changed, so snapshots stay stable between changes. */
export function memoizeView<P extends Record<string, unknown>, V>(compute: (parts: P) => V): (parts: P) => V {
  let last: { parts: P; view: V } | null = null;
  return (parts) => {
    const same = last !== null && Object.keys(parts).every((key) => Object.is(parts[key], last?.parts[key]));
    if (!same || last === null) last = { parts, view: compute(parts) };
    return last.view;
  };
}
