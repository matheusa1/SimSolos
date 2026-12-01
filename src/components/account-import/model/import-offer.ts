import { createAccountResource, type AccountResource } from "@/components/account-data/model/account-resource";
import { INITIAL_DATA_SOURCE, nextDataSource, type SourceSession } from "@/components/account-data/model/data-source";
import type { AccountResult } from "@/server/account/with-account";
import { isEmptyData, keysInAccount, offerOf, type ImportData } from "./importable-items";
import { accept, decline, dismiss } from "./offer-answers";
import { offerSummary } from "./offer-messages";
import { createOfferState, HIDDEN_OFFER, selectionOf, type OfferDependencies, type OfferState } from "./offer-state";

export { HIDDEN_OFFER, type ImportOfferView, type OfferStep } from "./offer-state";

type Options = OfferDependencies & { load: () => Promise<AccountResult<ImportData>>; loadTimeoutMs: number };

const NOTHING: ImportData = { templates: [], overrides: {} };

/**
 * Whether this account could still be asked something. If not, it is not even queried: server
 * actions run one at a time, so a useless load would delay what the user does (CA23).
 */
function mayAsk({ dependencies, dismissed }: OfferState, userId: string): boolean {
  const { declined, known } = dependencies.memory.read(userId);
  return !declined && !dismissed.has(userId) && !isEmptyData(offerOf(dependencies.readBrowser(), NOTHING, known));
}

/** Decided once per account selection, when its data first loads. */
function evaluate(state: OfferState, userId: string, account: ImportData): void {
  const { memory, readBrowser } = state.dependencies;
  const browser = readBrowser();
  state.selection.evaluated = true;
  memory.remember(userId, keysInAccount(browser, account));
  const offer = offerOf(browser, account, memory.read(userId).known);
  if (isEmptyData(offer)) return;
  state.selection.offer = offer;
  state.view.set({ open: true, step: { kind: "question", summary: offerSummary(offer), importing: false, failure: null } });
}

function evaluateLoaded(state: OfferState, account: AccountResource<ImportData>): void {
  const { userId, status, data } = account.getSnapshot();
  const { selection } = state;
  if (status === "ready" && data !== null && userId !== null && userId === selection.userId && !selection.evaluated) {
    evaluate(state, userId, data);
  }
}

/** Another account (or none) closes the dialog and orphans whatever was running for the previous one (CA08). */
function select(state: OfferState, account: AccountResource<ImportData>, userId: string | null): void {
  if (userId === state.selection.userId) return;
  state.selection = selectionOf(userId);
  state.view.set(HIDDEN_OFFER);
  account.select(userId !== null && mayAsk(state, userId) ? userId : null);
}

/**
 * The offer to import this browser's data (CA21): only for a registered user whose account data
 * was loaded, never for a visitor, while loading or after a failed load.
 */
export function createImportOffer({ load, loadTimeoutMs, ...dependencies }: Options) {
  const account = createAccountResource({ load, timeoutMs: loadTimeoutMs });
  const state = createOfferState(dependencies);
  let source = INITIAL_DATA_SOURCE;
  account.subscribe(() => evaluateLoaded(state, account));
  const setSession = (session: SourceSession) => {
    source = nextDataSource(source, session);
    select(state, account, source.kind === "account" ? source.userId : null);
  };
  return {
    subscribe: state.view.subscribe,
    getSnapshot: state.view.get,
    setSession,
    accept: () => accept(state),
    decline: () => decline(state),
    dismiss: () => dismiss(state),
  };
}

export type ImportOffer = ReturnType<typeof createImportOffer>;
