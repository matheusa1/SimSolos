"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { focusHistoryTarget } from "./focus-ids";
import type { HistoryItemView } from "./model/item-view";
import { forgetRemoval, pendingFocusTarget, type PendingFocus } from "./model/pending-focus";
import type { BoardPort } from "./model/settle";

export type HistoryBoardActions = BoardPort & {
  /** Called before an action, which may take the item out of the list. */
  startAction: (id: string) => void;
  /** Called when a pagination link navigates. */
  startPageChange: () => void;
};

/** Moves focus once the list, which survives reloads and pagination, shows the awaited result. */
function usePendingFocus(items: HistoryItemView[], page: number) {
  const pending = useRef<PendingFocus | null>(null);
  const moveFocus = useCallback(() => {
    const target = pendingFocusTarget(pending.current, { ids: items.map((item) => item.id), page });
    if (!target) return;
    pending.current = null;
    focusHistoryTarget(target);
  }, [items, page]);
  useEffect(() => moveFocus(), [moveFocus]);
  const expectRemoval = (id: string) => {
    pending.current = { kind: "removal", id, ids: items.map((item) => item.id), page };
  };
  const expectPageChange = () => {
    pending.current = { kind: "pageChange", page };
  };
  const keepItem = (id: string) => {
    pending.current = forgetRemoval(pending.current, id);
  };
  return { expectRemoval, expectPageChange, keepItem };
}

/** What the items share: the announcement of their actions, the reload and the focus after it. */
export function useHistoryBoard(items: HistoryItemView[], page: number) {
  const router = useRouter();
  const [announcement, setAnnouncement] = useState("");
  const focus = usePendingFocus(items, page);
  /** A new action or page leaves the previous notice behind. */
  const clearNoticeAnd = (expect: () => void) => {
    setAnnouncement("");
    expect();
  };
  const actions: HistoryBoardActions = {
    announce: setAnnouncement,
    keepItem: focus.keepItem,
    reload: (href) => (href ? router.replace(href) : router.refresh()),
    startAction: (id) => clearNoticeAnd(() => focus.expectRemoval(id)),
    startPageChange: () => clearNoticeAnd(focus.expectPageChange),
  };
  return { announcement, actions };
}
