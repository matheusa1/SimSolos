"use client";

import { useState } from "react";
import { forgetSampling, tabRegistry } from "@/components/analysis/csv-import/model/sampling-queue-registry";
import { deleteAnalysisAction } from "@/server/history/actions";
import { deleteSamplingAction } from "@/server/sampling/actions";
import { deleteOutcome, runHistoryAction, type HistoryActionOutcome } from "../model/action-outcome";
import type { HistoryItemView } from "../model/item-view";
import { pageBeforeDelete } from "../model/pagination";
import { settleDelete } from "../model/settle";
import type { HistoryBoardActions } from "../use-history-board";

const DELETE_ACTIONS = { analysis: deleteAnalysisAction, sampling: deleteSamplingAction };

type DeleteOptions = { id: string; kind: HistoryItemView["kind"]; page: number; itemCount: number; board: HistoryBoardActions };

/** Deletes and tells the list; only a refusal is left for the dialog to show. */
async function requestDeletion({ id, kind, page, itemCount, board }: DeleteOptions): Promise<HistoryActionOutcome | null> {
  board.startAction(id);
  const outcome = deleteOutcome(await runHistoryAction(() => DELETE_ACTIONS[kind](id)), kind);
  if (!settleDelete(outcome, id, board, pageBeforeDelete(page, itemCount))) return outcome;
  // Nothing the analysis screen left pending can be sent anymore (CA11).
  if (kind === "sampling") forgetSampling(tabRegistry, id);
  return null;
}

/** Confirmation dialog of one deletion; cancelling changes nothing (CA17). */
export function useDeleteAnalysis(options: DeleteOptions) {
  const [isOpen, setOpen] = useState(false);
  const [isPending, setPending] = useState(false);
  const [failure, setFailure] = useState<HistoryActionOutcome>();
  // The dialog cannot be dismissed while the request runs.
  const changeOpen = (open: boolean) => {
    if (isPending) return;
    setFailure(undefined);
    setOpen(open);
  };
  const confirm = async () => {
    if (isPending) return;
    setPending(true);
    setFailure(undefined);
    const refusal = await requestDeletion(options);
    setPending(false);
    return refusal ? setFailure(refusal) : setOpen(false);
  };
  return { isOpen, isPending, failure, changeOpen, confirm };
}
