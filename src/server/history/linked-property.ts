import { and, eq } from "drizzle-orm";
import { analysis, property } from "@/server/db/schema";

/**
 * Left join condition for the property an analysis is linked to. Requiring the same owner keeps
 * another account's property out even if a foreign link ever existed (CA11).
 */
export const linkedProperty = and(eq(property.id, analysis.propertyId), eq(property.userId, analysis.userId));
