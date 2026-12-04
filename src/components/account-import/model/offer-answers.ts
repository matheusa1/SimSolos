import { keysOf, type ImportData } from "./importable-items";
import { importedMessage, importFailureMessage } from "./offer-messages";
import { close, openQuestion, type OfferState, type OfferStep } from "./offer-state";
import { addCounts, runImport, type ImportOutcome } from "./run-import";

const show = (state: OfferState, step: OfferStep) => state.view.set({ open: true, step });

type Asked = { userId: string; offer: ImportData; summary: string };

/** Only a success counts as an answer: after a failure the question stays, to be retried (CA23). */
function stepAfter(state: OfferState, outcome: ImportOutcome, { userId, offer, summary }: Asked): OfferStep {
  const { selection, dependencies } = state;
  selection.copied = addCounts(selection.copied, outcome.added);
  if (!outcome.ok) {
    selection.failed = true;
    return { kind: "question", summary, importing: false, failure: importFailureMessage(outcome.reason) };
  }
  dependencies.memory.remember(userId, keysOf(offer));
  return { kind: "imported", message: importedMessage(offer, selection.copied, selection.failed) };
}

export async function accept(state: OfferState): Promise<void> {
  const question = openQuestion(state);
  if (question === null) return;
  const { step, userId, offer } = question;
  const { selection, dependencies } = state;
  show(state, { ...step, importing: true, failure: null });
  const isCurrent = () => state.selection === selection;
  const outcome = await runImport({ port: dependencies.port, data: offer, userId, isCurrent, timeoutMs: dependencies.importTimeoutMs });
  if (outcome === null) return;
  dependencies.onImported();
  show(state, stepAfter(state, outcome, { userId, offer, summary: step.summary }));
}

/** CA21: nothing is copied and this account is not asked again in this browser. */
export function decline(state: OfferState): void {
  const question = openQuestion(state);
  if (question === null) return;
  state.dependencies.memory.decline(question.userId);
  close(state);
}

/**
 * Closing (Esc, close button, outside press) is not a refusal, which only the decline button is: an
 * accidental close would lose the offer for good. Asked again on the next page load only.
 * Ignored while importing.
 */
export function dismiss(state: OfferState): void {
  const { step } = state.view.get();
  if (step?.kind === "question" && step.importing) return;
  const question = openQuestion(state);
  if (question !== null) state.dismissed.add(question.userId);
  close(state);
}
