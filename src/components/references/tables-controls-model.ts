import { availabilityNoticeOf } from "@/components/account-data/model/availability-notice";
import { allowsChanges, type Availability } from "@/components/account-data/model/source-switch";
import { mutationFeedback, type MutationOutcome } from "@/components/account-data/model/mutation-outcome";
import { ptBR } from "@/i18n/pt-BR";

type TablesStatus = { availability: Availability; saving: boolean; isEditorOpen: boolean };

/** What the interpretation tables allow and say, according to the active source. */
export function tablesControls({ availability, saving, isEditorOpen }: TablesStatus) {
  const { overridesLoading, overridesUnavailable, sessionUnverified } = ptBR.accountData;
  const isReady = allowsChanges(availability);
  return {
    /** Changes are refused until the active source is known; an unverified session changes this browser only. */
    isReady,
    isSaving: saving,
    isEditingBlocked: !isReady || saving,
    /** A save made outside the dialog; the open dialog announces its own. */
    isRestoringAll: saving && !isEditorOpen,
    availabilityNotice: availabilityNoticeOf(availability, { loading: overridesLoading, unavailable: overridesUnavailable, unverified: sessionUnverified }),
  };
}

/** The dialog stays open while saving: closing it would lose the reason of a failure (CA23). */
export function shouldCloseEditor(requestedOpen: boolean, isSaving: boolean): boolean {
  return !requestedOpen && !isSaving;
}

export type RestoreAllUpdate = { failure: string | null; announcement: string; moveFocus: boolean };

/** After "Restaurar todos": announce it and move focus (the button goes away), or say why it failed; null for a repeated click. */
export function restoreAllUpdate(outcome: MutationOutcome): RestoreAllUpdate | null {
  const feedback = mutationFeedback(outcome);
  if (feedback.kind === "ignored") return null;
  if (feedback.kind === "failed") return { failure: feedback.message, announcement: "", moveFocus: false };
  return { failure: null, announcement: ptBR.accountData.restoredAll, moveFocus: true };
}
