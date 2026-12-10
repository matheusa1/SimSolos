import type { AccountState } from "@/components/auth/model/account-state";
import { MAX_SAMPLING_NAME, type SamplingDocument } from "@/server/sampling/types";
import type { LinkedProperty } from "./property-link";
import { defaultSamplingName } from "./sampling-name";
import { toSamplingDocument, toSamplingEntry } from "./sampling-payload";
import { reloadSampling, type LoadSampling } from "./sampling-reload";
import { setAccount } from "./sampling-sync-account";
import { createDocumentDebounce } from "./sampling-sync-debounce";
import { createQueueSlot, type SamplingLinkDeps } from "./sampling-sync-link";
import { editedState, type SamplingSnapshot } from "./sampling-sync-snapshot";
import type { SamplesState } from "./samples-state";
import { cutText } from "./text-cut";

export const SYNC_DELAY_MS = 800;

export type SamplingSessionDeps = SamplingLinkDeps & { onName: (name: string | null) => void };

/** Where the sampling came from: a CSV file, by hand, or reopened from the history with its saved name (CA09). */
export type ApplyOrigin = { fileName?: string | null; restoredId?: string; name?: string; updatedAt?: Date | null; outdated?: boolean };

type Open = {
  state: SamplesState;
  linked: LinkedProperty | null;
  name: string;
  debounce: ReturnType<typeof createDocumentDebounce>;
};

export type Session = {
  deps: SamplingSessionDeps;
  slot: ReturnType<typeof createQueueSlot>;
  account: AccountState["status"];
  userId: string | null;
  /** Bumped whenever the screen is asked for another sampling: an older reload is ignored. */
  generation: number;
  open: Open | null;
  /** The account was left with a sampling being saved: it is not saved anymore. */
  detached: boolean;
};

const copyOf = ({ state, linked, name }: Omit<Open, "debounce">) => ({ state, linked, name });

const documentOf = ({ state, linked, name }: Omit<Open, "debounce">): SamplingDocument => toSamplingDocument(state, linked, name);

/** Keeps the latest content with its queue and sends it after the delay. */
function changed(session: Session, current: Open): void {
  session.slot.remember(copyOf(current));
  current.debounce.schedule(documentOf(current));
}

/** Sends what is pending, tries a failed save once more and forgets the sampling (CA10). */
function close(session: Session): void {
  const { open } = session;
  const queue = session.slot.get();
  // Dropped first: from here on its outcomes are the previous sampling's.
  session.slot.drop();
  Object.assign(session, { open: null, detached: false, generation: session.generation + 1 });
  session.deps.onName(null);
  session.deps.onNotice("reset");
  if (session.account !== "registered") return queue?.reset();
  if (!queue) return;
  open?.debounce.flush();
  queue.retry();
  // Left with changes too large to be sent: the reset above must not leave that unsaid.
  if (queue.isHeldBack()) session.deps.onNotice("previous-failed");
}

function open(session: Session, state: SamplesState | null, linked: LinkedProperty | null, origin: ApplyOrigin): void {
  close(session);
  if (!state) return;
  const fileName = origin.fileName ?? null;
  const name = origin.name ?? defaultSamplingName(fileName);
  const entry = () => toSamplingEntry(state, linked, { name, fileName });
  const { account, userId } = session;
  const { restoredId, updatedAt: base = null } = origin;
  session.slot.open({ account, userId, copy: { state, linked, name }, restoredId, base, entry });
  if (origin.outdated) session.deps.onNotice("outdated");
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
  changed(session, current);
}

/** The name is trimmed; a blank one is refused and the previous one stays (CA08). */
function rename(session: Session, name: string): boolean {
  const current = session.open;
  const trimmed = name.trim();
  if (!current || trimmed === "") return false;
  current.name = cutText(trimmed, MAX_SAMPLING_NAME);
  session.deps.onName(current.name);
  changed(session, current);
  current.debounce.flush();
  return true;
}

/** Something would be lost by leaving the page: waiting, being sent or failed. */
function hasUnsaved({ slot, open }: Session): boolean {
  return slot.hasUnsaved() || (slot.get() !== null && Boolean(open?.debounce.isPending()));
}

function retry(session: Session): void {
  if (session.account !== "registered") return;
  session.open?.debounce.flush();
  session.slot.get()?.retry();
}

/** Null when the screen was asked for something else while the sampling was being read. */
async function reload(session: Session, id: string, load: LoadSampling) {
  const generation = (session.generation += 1);
  const result = await reloadSampling(session.slot.records, id, load);
  return generation === session.generation ? result : null;
}

const initialSession = (deps: SamplingSessionDeps): Session => ({
  deps,
  slot: createQueueSlot(deps),
  account: "loading",
  userId: null,
  generation: 0,
  open: null,
  detached: false,
});

/** Keeps the screen's sampling saved as it changes; the caller only reports what happens to it. */
export function createSamplingSession(deps: SamplingSessionDeps) {
  const session = initialSession(deps);
  return {
    setAccount: (account: AccountState["status"], userId: string | null = null) => setAccount(session, account, userId),
    open: (state: SamplesState | null, linked: LinkedProperty | null, origin: ApplyOrigin = {}) => open(session, state, linked, origin),
    createManual: (state: SamplesState, linked: LinkedProperty | null) => open(session, state, linked, {}),
    reload: (id: string, load: LoadSampling) => reload(session, id, load),
    track: (snapshot: SamplingSnapshot) => track(session, snapshot),
    flush: () => session.open?.debounce.flush(),
    rename: (name: string) => rename(session, name),
    close: () => close(session),
    retry: () => retry(session),
    hasUnsaved: () => hasUnsaved(session),
    currentId: () => session.slot.get()?.currentId() ?? null,
  };
}
