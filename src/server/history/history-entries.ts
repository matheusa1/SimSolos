import { count, eq, sql } from "drizzle-orm";
import { unionAll } from "drizzle-orm/pg-core";
import type { Database } from "@/server/db/database";
import { analysis, sampling } from "@/server/db/schema";
import { HISTORY_PAGE_SIZE } from "./list-analyses";

export type HistoryKind = "analysis" | "sampling";

/** One history item before its details are loaded. */
export type HistoryEntryRef = { kind: HistoryKind; id: string };

/** Analyses and samplings of the user, together. */
export async function countHistory(db: Database, userId: string): Promise<number> {
  const [analyses, samplings] = await Promise.all([
    db.select({ total: count() }).from(analysis).where(eq(analysis.userId, userId)),
    db.select({ total: count() }).from(sampling).where(eq(sampling.userId, userId)),
  ]);
  return (analyses[0]?.total ?? 0) + (samplings[0]?.total ?? 0);
}

function analysisEntries(db: Database, userId: string) {
  return db
    .select({ kind: sql<HistoryKind>`'analysis'`.as("kind"), id: analysis.id, at: sql`${analysis.lastInterpretedAt}`.as("at") })
    .from(analysis)
    .where(eq(analysis.userId, userId));
}

function samplingEntries(db: Database, userId: string) {
  return db
    .select({ kind: sql<HistoryKind>`'sampling'`.as("kind"), id: sampling.id, at: sql`${sampling.updatedAt}`.as("at") })
    .from(sampling)
    .where(eq(sampling.userId, userId));
}

/**
 * One page of the user's history, paged in the database: analyses by interpretation time and
 * samplings by last change, most recent first, ties broken by id so the order never changes (CA04).
 */
export async function selectHistoryEntries(db: Database, userId: string, page: number): Promise<HistoryEntryRef[]> {
  const rows = await unionAll(analysisEntries(db, userId), samplingEntries(db, userId))
    .orderBy(sql`at desc`, sql`id asc`)
    .limit(HISTORY_PAGE_SIZE)
    .offset((page - 1) * HISTORY_PAGE_SIZE);
  return rows.map(({ kind, id }) => ({ kind, id }));
}
