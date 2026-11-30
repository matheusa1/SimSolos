import type { HistoryActionOutcome } from "./action-outcome";

export type BoardPort = {
  announce: (message: string) => void;
  /** This item is not leaving the list. */
  keepItem: (id: string) => void;
  /** Shows the list again: at the given address, or the current one. */
  reload: (href: string | null) => void;
};

/** True when the rename form is finished. */
export function settleRename(outcome: HistoryActionOutcome, id: string, board: BoardPort): boolean {
  if (outcome.status !== "gone") board.keepItem(id);
  if (outcome.status === "failed") return false;
  board.announce(outcome.message);
  board.reload(null);
  return true;
}

/** True when the confirmation dialog is finished. */
export function settleDelete(
  outcome: HistoryActionOutcome,
  id: string,
  board: BoardPort,
  previousPageHref: string | null,
): boolean {
  if (outcome.status === "failed") {
    board.keepItem(id);
    return false;
  }
  board.announce(outcome.message);
  board.reload(previousPageHref);
  return true;
}
