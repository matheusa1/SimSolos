import { and, asc, eq, sql } from "drizzle-orm";
import type { Database } from "@/server/db/database";
import { analysis, analysisCorrection, analysisRuleBound, property } from "@/server/db/schema";
import { isAnalysisId } from "./fields";
import { linkedProperty } from "./linked-property";
import { toSavedAnalysis } from "./saved-analysis";
import type { SavedAnalysis } from "./types";

/** The geography column comes back as raw text, so the coordinates are read in SQL. */
const savedPoint = sql<SavedAnalysis["location"]>`case when ${analysis.location} is null then null
  else json_build_object('lng', ST_X(${analysis.location}::geometry), 'lat', ST_Y(${analysis.location}::geometry)) end`;

function readBounds(db: Database, analysisId: string) {
  return db
    .select({ ruleId: analysisRuleBound.ruleId, position: analysisRuleBound.position, upperBound: analysisRuleBound.upperBound })
    .from(analysisRuleBound)
    .where(eq(analysisRuleBound.analysisId, analysisId))
    .orderBy(asc(analysisRuleBound.ruleId), asc(analysisRuleBound.position));
}

/**
 * The user's analysis with everything needed to interpret it again, or null when it does not
 * exist, belongs to someone else or the id is malformed: the same answer for all (CA18).
 * Read-only: it never moves the analysis in the history (CA14).
 */
export async function getAnalysis(db: Database, userId: string, id: string): Promise<SavedAnalysis | null> {
  if (!isAnalysisId(id)) return null;
  const [found] = await db
    .select({ row: analysis, correction: analysisCorrection, propertyName: property.name, location: savedPoint })
    .from(analysis)
    .innerJoin(analysisCorrection, eq(analysisCorrection.analysisId, analysis.id))
    .leftJoin(property, linkedProperty)
    .where(and(eq(analysis.id, id), eq(analysis.userId, userId)));
  if (!found) return null;
  return toSavedAnalysis({ ...found, bounds: await readBounds(db, id) });
}
