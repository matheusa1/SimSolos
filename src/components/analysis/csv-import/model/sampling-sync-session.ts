import type { AccountState } from "@/components/auth/model/account-state";
import { MAX_SAMPLING_NAME, type SamplingDocument } from "@/server/sampling/types";
import type { LinkedProperty } from "./property-link";
import { defaultSamplingName } from "./sampling-name";
import { toSamplingDocument, toSamplingEntry } from "./sampling-payload";
import { createDocumentDebounce } from "./sampling-sync-debounce";
import { createQueueSlot, type SamplingLinkDeps } from "./sampling-sync-link";
import { editedState, type SamplingSnapshot } from "./sampling-sync-snapshot";
import type { SamplesState } from "./samples-state";
import { cutText } from "./text-cut";

export const SYNC_DELAY_MS = 800;

export type SamplingSessionDeps = SamplingLinkDeps & { onName: (name: string | null) => void };

/** Where the sampling came from: a CSV file, by hand, or reopened from the history with its saved name (CA09). */
export type ApplyOrigin = { fileName?: string | null; restoredId?: string; name?: string };

type Open = {
  state: SamplesState;
  linked: LinkedProperty | null;
  name: string;
  debounce: ReturnType<typeof createDocumentDebounce>;
};

type Session = {
  deps: SamplingSessionDeps;
  slot: ReturnType<typeof createQueueSlot>;
  account: AccountState["status"];
  open: Open | null;
  /** The account was left with a sampling being saved: it is not saved anymore. */
  detached: boolean;
};

const documentOf = ({ state, linked, name }: Omit<Open, "debounce">): SamplingDocument => toSamplingDocument(state, linked, name);

/** Sends what is pending, tries a failed save once more and forgets the sampling (CA10). */
function close(session: Session): void {
  const { open } = session;
  const queue = session.slot.get();
  // Dropped first: from here on its outcomes are the previous sampling's.
  session.slot.drop();
  Object.assign(session, { open: null, detached: false });
  session.deps.onName(null);
  session.deps.onNotice("reset");
  if (session.account !== "registered") return queue?.reset();
  if (!queue) return;
  open?.debounce.flush();
  queue.retry();
}

function open(session: Session, state: SamplesState | null, linked: LinkedProperty | null, origin: ApplyOrigin): void {
  close(session);
  if (!state) return;
  const fileName = origin.fileName ?? null;
  const name = origin.name ?? defaultSamplingName(fileName);
  const entry = () => toSamplingEntry(state, linked, { name, fileName });
  session.slot.open({ account: session.account, state, restoredId: origin.restoredId, entry });
  // Bound to this sampling's queue, so a late send never reaches another one.
  const queue = session.slot.get();
  const send = (document: SamplingDocument) => queue?.push(document);
  const debounce = createDocumentDebounce(toSamplingDocument(state, linked, name), send, SYNC_DELAY_MS);
  session.open = { state, linked, name, debounce };
  session.deps.onName(name);
}

function track(session: Session, { state, linked, values, averageMode, detached }: SamplingSnapshot): void {
  const current = session.open;
  if (!current || !state) return;
  Object.assign(current, { state: editedState(state, values, averageMode || Boolean(detached)), linked });
  current.debounce.schedule(documentOf(current));
}

/** The name is trimmed; a blank one is refused and the previous one stays (CA08). */
function rename(session: Session, name: string): boolean {
  const current = session.open;
  const trimmed = name.trim();
  if (!current || trimmed === "") return false;
  current.name = cutText(trimmed, MAX_SAMPLING_NAME);
  session.deps.onName(current.name);
  current.debounce.schedule(documentOf(current));
  current.debounce.flush();
  return true;
}

function leaveAccount(session: Session): void {
  if (session.slot.get()) session.detached = true;
  session.open?.debounce.cancel();
  session.slot.discardAll();
}

/** Something would be lost by leaving the page: waiting, being sent or failed. */
function hasUnsaved({ slot, open }: Session): boolean {
  return slot.hasUnsaved() || (slot.get() !== null && Boolean(open?.debounce.isPending()));
}

function setAccount(session: Session, account: AccountState["status"]): void {
  session.account = account;
  if (account === "anonymous") return leaveAccount(session);
  if (account !== "registered") return;
  session.slot.get()?.release();
  if (session.detached) session.deps.onNotice("detached");
}

function retry(session: Session): void {
  if (session.account !== "registered") return;
  session.open?.debounce.flush();
  session.slot.get()?.retry();
}

/** Keeps the screen's sampling saved as it changes; the caller only reports what happens to it. */
export function createSamplingSession(deps: SamplingSessionDeps) {
  const session: Session = { deps, slot: createQueueSlot(deps), account: "loading", open: null, detached: false };
  return {
    setAccount: (account: AccountState["status"]) => setAccount(session, account),
    open: (state: SamplesState | null, linked: LinkedProperty | null, origin: ApplyOrigin = {}) => open(session, state, linked, origin),
    createManual: (state: SamplesState, linked: LinkedProperty | null) => open(session, state, linked, {}),
    track: (snapshot: SamplingSnapshot) => track(session, snapshot),
    flush: () => session.open?.debounce.flush(),
    rename: (name: string) => rename(session, name),
    close: () => close(session),
    retry: () => retry(session),
    hasUnsaved: () => hasUnsaved(session),
    currentId: () => session.slot.get()?.currentId() ?? null,
  };
}
