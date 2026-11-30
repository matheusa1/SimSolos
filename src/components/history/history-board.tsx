"use client";

import { HistoryList } from "./history-list";
import type { HistoryItemView } from "./model/item-view";
import { useHistoryBoard } from "./use-history-board";

type HistoryBoardProps = { items: HistoryItemView[]; page: number; totalPages: number };

/** Stays mounted when the list empties or changes page, so action results are still announced. */
export function HistoryBoard(props: HistoryBoardProps) {
  const { announcement, actions } = useHistoryBoard(props.items, props.page);
  return (
    <div className="flex flex-col gap-4">
      <p role="status" className="rounded-lg border border-border bg-muted p-3 text-sm empty:sr-only">
        {announcement}
      </p>
      <HistoryList {...props} board={actions} />
    </div>
  );
}
