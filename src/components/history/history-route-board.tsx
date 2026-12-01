"use client";

import { useRouter } from "next/navigation";
import { HistoryBoard } from "./history-board";
import { historyHref } from "./model/pagination";
import type { HistoryItemView } from "./model/item-view";

type RouteBoardProps = { items: HistoryItemView[]; page: number; totalPages: number };

// removed with the /history route (plan task 8)
export function HistoryRouteBoard(props: RouteBoardProps) {
  const router = useRouter();
  const reload = (page: number | null) => (page ? router.replace(historyHref(page)) : router.refresh());
  return <HistoryBoard {...props} reload={reload} />;
}
