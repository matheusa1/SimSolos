import { and, desc, eq } from "drizzle-orm";
import { AccountError } from "@/server/account/with-account";
import type { Database } from "@/server/db/database";
import { property } from "@/server/db/schema";
import type { GeoJsonPolygon, PropertyFieldErrors, PropertyInput } from "./property-input";
import {
  geoJsonColumn,
  insertProperty,
  isPropertyId,
  isUniqueViolation,
  isValidPolygon,
  summaryColumns,
} from "./property-rows";

export type PropertySummary = {
  id: string;
  name: string;
  municipality: string | null;
  notes: string | null;
  areaHa: number;
  createdAt: Date;
};

export type OwnedProperty = { id: string; name: string };

export type CreatePropertyResult =
  | { status: "created"; property: PropertySummary }
  | { status: "invalid"; fieldErrors: PropertyFieldErrors };

const ownedBy = (userId: string, id: string) => and(eq(property.id, id), eq(property.userId, userId));

/** The account's properties, newest first (CA07). */
export function listProperties(db: Database, userId: string): Promise<PropertySummary[]> {
  return db
    .select(summaryColumns)
    .from(property)
    .where(eq(property.userId, userId))
    .orderBy(desc(property.createdAt), property.id);
}

/**
 * Creates a property of the account. A polygon PostGIS rejects and a name the account already uses
 * (case-insensitive, enforced by the unique index even under concurrent requests) answer "invalid" (CA08).
 */
export async function createProperty(db: Database, userId: string, input: PropertyInput): Promise<CreatePropertyResult> {
  if (!(await isValidPolygon(db, input.polygon))) return { status: "invalid", fieldErrors: { polygon: ["polygon.invalid"] } };
  try {
    return { status: "created", property: await insertProperty(db, userId, input) };
  } catch (error) {
    if (isUniqueViolation(error)) return { status: "invalid", fieldErrors: { name: ["name.duplicate"] } };
    throw error;
  }
}

/** Removes the account's property; analyses linked to it stay, unlinked (CA10). Someone else's is "notFound". */
export async function deleteProperty(db: Database, userId: string, id: string): Promise<void> {
  if (!isPropertyId(id)) throw new AccountError("notFound");
  const deleted = await db.delete(property).where(ownedBy(userId, id)).returning({ id: property.id });
  if (deleted.length === 0) throw new AccountError("notFound");
}

/** The account's property with this id, or null when missing, malformed or someone else's. */
export async function findOwnedProperty(db: Database, userId: string, id: string): Promise<OwnedProperty | null> {
  if (!isPropertyId(id)) return null;
  const [row] = await db.select({ id: property.id, name: property.name }).from(property).where(ownedBy(userId, id));
  return row ?? null;
}

/** The polygon of the account's property, or null when missing, malformed or someone else's (CA14). */
export async function findOwnedPropertyGeometry(db: Database, userId: string, id: string): Promise<GeoJsonPolygon | null> {
  if (!isPropertyId(id)) return null;
  const [row] = await db.select({ geoJson: geoJsonColumn }).from(property).where(ownedBy(userId, id));
  return row ? (JSON.parse(row.geoJson) as GeoJsonPolygon) : null;
}
