import type { AccountResult } from "@/server/account/with-account";
import type { HistoryPage } from "@/server/history/history-types";
import { historyItemView, type HistoryItemView } from "./item-view";

export type HistoryPageState =
  | { kind: "invite" }
  | { kind: "unavailable" }
  | { kind: "list"; items: HistoryItemView[]; page: number; totalPages: number };

/** What the history page shows; no failure detail goes further than this (CA23). */
export function historyPageState(result: AccountResult<HistoryPage>): HistoryPageState {
  if (!result.ok) return { kind: result.reason === "unauthenticated" ? "invite" : "unavailable" };
  const { items, page, totalPages } = result.data;
  return { kind: "list", items: items.map(historyItemView), page, totalPages };
}
