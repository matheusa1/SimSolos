"use client";

import { useState, type FormEvent } from "react";
import { useErrorFocus } from "@/components/auth/forms/use-error-focus";
import { renameAnalysisAction } from "@/server/history/actions";
import { renameOutcome, runHistoryAction, type HistoryActionOutcome } from "../model/action-outcome";
import type { HistoryItemView } from "../model/item-view";
import { validateName } from "../model/rename";
import { settleRename } from "../model/settle";
import type { HistoryBoardActions } from "../use-history-board";

type RenameRefusal = { fieldErrors?: Record<string, string>; action?: HistoryActionOutcome };

type RenameOptions = {
  item: HistoryItemView;
  fieldId: string;
  board: HistoryBoardActions;
  /** Held by the item, whose rename button must not close the form while saving. */
  isPending: boolean;
  onPendingChange: (isPending: boolean) => void;
  onClose: () => void;
};

/** Sends the new name; a refusal stays on the form, as a field error or as the action failure. */
function renameRequest(options: RenameOptions, setRefusal: (refusal: RenameRefusal) => void) {
  const { item, board, onPendingChange, onClose } = options;
  return async (name: string | null) => {
    onPendingChange(true);
    board.startAction(item.id);
    const outcome = renameOutcome(await runHistoryAction(() => renameAnalysisAction(item.id, name)), name);
    onPendingChange(false);
    if (settleRename(outcome, item.id, board)) return onClose();
    setRefusal({ action: outcome });
  };
}

export function useRenameAnalysis(options: RenameOptions) {
  const [name, setName] = useState(options.item.name);
  const [refusal, setRefusal] = useState<RenameRefusal>();
  const { isPending } = options;
  const send = renameRequest(options, setRefusal);
  const { trackSubmitted, errorAnnouncement } = useErrorFocus(refusal);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isPending) return;
    trackSubmitted(event.currentTarget);
    const validation = validateName(name);
    if (!validation.ok) return setRefusal({ fieldErrors: { [options.fieldId]: validation.message } });
    setRefusal(undefined);
    void send(validation.name);
  };
  const fieldError = refusal?.fieldErrors?.[options.fieldId];
  return { name, setName, submit, isPending, fieldError, failure: refusal?.action, errorAnnouncement };
}
