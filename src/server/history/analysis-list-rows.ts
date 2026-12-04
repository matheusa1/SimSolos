import type { Database } from "@/server/db/database";
import { analysis, property } from "@/server/db/schema";
import { linkedProperty } from "./linked-property";
import type { AnalysisListItem } from "./types";

/** Columns of one history item, with the current name of the linked property (CA16); filter and order are the caller's. */
export function selectAnalysisListRows(db: Database) {
  return db
    .select({
      id: analysis.id,
      name: analysis.name,
      sampleLabel: analysis.sampleLabel,
      propertyName: property.name,
      lastInterpretedAt: analysis.lastInterpretedAt,
      clayPercent: analysis.clayPercent,
      phosphorus: analysis.phosphorusMgDm3,
      potassium: analysis.potassium,
      potassiumUnit: analysis.potassiumUnit,
      phCaCl2: analysis.phCaCl2,
      carbon: analysis.carbonGDm3,
    })
    .from(analysis)
    .leftJoin(property, linkedProperty);
}

export type AnalysisListRow = Awaited<ReturnType<typeof selectAnalysisListRows>>[number];

export function toAnalysisListItem({ id, name, sampleLabel, propertyName, lastInterpretedAt, ...summary }: AnalysisListRow): AnalysisListItem {
  return { id, name, sampleLabel, propertyName, lastInterpretedAt, summary };
}
