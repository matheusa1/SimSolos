import { and, eq } from "drizzle-orm";
import { analysis, property, sampling } from "@/server/db/schema";

/**
 * Left join condition for the property an analysis is linked to. Requiring the same owner keeps
 * another account's property out even if a foreign link ever existed (CA11).
 */
export const linkedProperty = and(eq(property.id, analysis.propertyId), eq(property.userId, analysis.userId));

/** Same rule for the property a sampling is linked to (CA07, CA08). */
export const linkedSamplingProperty = and(eq(property.id, sampling.propertyId), eq(property.userId, sampling.userId));
