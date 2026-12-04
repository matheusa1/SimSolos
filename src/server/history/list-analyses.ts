import { asc, count, desc, eq } from "drizzle-orm";
import type { Database } from "@/server/db/database";
import { analysis } from "@/server/db/schema";
import { selectAnalysisListRows, toAnalysisListItem } from "./analysis-list-rows";
import type { AnalysisPage } from "./types";

export const HISTORY_PAGE_SIZE = 10;

/** Any page outside 1..totalPages (or not an integer) becomes the nearest valid one. */
export function clampPage(requested: number, totalPages: number): number {
  if (!Number.isFinite(requested)) return 1;
  return Math.min(Math.max(Math.trunc(requested), 1), totalPages);
}

async function countAnalyses(db: Database, userId: string): Promise<number> {
  const [row] = await db.select({ total: count() }).from(analysis).where(eq(analysis.userId, userId));
  return row?.total ?? 0;
}

function selectPage(db: Database, userId: string, page: number) {
  return selectAnalysisListRows(db)
    .where(eq(analysis.userId, userId))
    .orderBy(desc(analysis.lastInterpretedAt), asc(analysis.id))
    .limit(HISTORY_PAGE_SIZE)
    .offset((page - 1) * HISTORY_PAGE_SIZE);
}

/** The user's history, most recently interpreted first, ties broken by id (CA13). Read-only (CA14). */
export async function listAnalyses(db: Database, userId: string, requestedPage: number): Promise<AnalysisPage> {
  const totalPages = Math.max(1, Math.ceil((await countAnalyses(db, userId)) / HISTORY_PAGE_SIZE));
  const page = clampPage(requestedPage, totalPages);
  const rows = await selectPage(db, userId, page);
  return { items: rows.map(toAnalysisListItem), page, totalPages };
}
