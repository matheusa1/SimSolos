import { and, eq, inArray } from "drizzle-orm";
import type { Database } from "@/server/db/database";
import { analysis } from "@/server/db/schema";
import { selectAnalysisListRows, toAnalysisListItem } from "./analysis-list-rows";
import { countHistory, selectHistoryEntries, type HistoryEntryRef, type HistoryKind } from "./history-entries";
import type { HistoryListItem, HistoryPage } from "./history-types";
import { clampPage, HISTORY_PAGE_SIZE } from "./list-analyses";
import { selectSamplingListItems } from "./sampling-list-rows";

async function selectAnalysisListItems(db: Database, userId: string, ids: string[]): Promise<HistoryListItem[]> {
  if (ids.length === 0) return [];
  const rows = await selectAnalysisListRows(db).where(and(eq(analysis.userId, userId), inArray(analysis.id, ids)));
  return rows.map((row) => ({ kind: "analysis", ...toAnalysisListItem(row) }));
}

const idsOf = (entries: HistoryEntryRef[], kind: HistoryKind) => entries.filter((entry) => entry.kind === kind).map(({ id }) => id);

/** Details of each entry of the page, kept in the page order. */
async function loadItems(db: Database, userId: string, entries: HistoryEntryRef[]): Promise<HistoryListItem[]> {
  const [analyses, samplings] = await Promise.all([
    selectAnalysisListItems(db, userId, idsOf(entries, "analysis")),
    selectSamplingListItems(db, userId, idsOf(entries, "sampling")),
  ]);
  const byKey = new Map([...analyses, ...samplings].map((item) => [`${item.kind}:${item.id}`, item]));
  return entries.flatMap(({ kind, id }) => byKey.get(`${kind}:${id}`) ?? []);
}

/** The user's analyses and samplings together, most recent first, ties broken by id (CA04). Read-only. */
export async function listHistory(db: Database, userId: string, requestedPage: number): Promise<HistoryPage> {
  const totalPages = Math.max(1, Math.ceil((await countHistory(db, userId)) / HISTORY_PAGE_SIZE));
  const page = clampPage(requestedPage, totalPages);
  const entries = await selectHistoryEntries(db, userId, page);
  return { items: await loadItems(db, userId, entries), page, totalPages };
}
