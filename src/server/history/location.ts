import { and, eq, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { AccountError } from "@/server/account/with-account";
import type { Database } from "@/server/db/database";
import { property } from "@/server/db/schema";

/** Position of a sample plot in WGS 84 degrees (CA09). */
export type Location = { lng: number; lat: number };

export type ParsedLocation = { ok: true; location: Location | null } | { ok: false };

/** Only real numbers inside the WGS 84 ranges; `z.number()` already refuses NaN and Infinity. */
const locationSchema = z.object({
  lng: z.number().min(-180).max(180),
  lat: z.number().min(-90).max(90),
});

/** Untrusted position from the client: absent is no location, anything malformed is invalid (CA10). */
export function parseLocation(raw: unknown): ParsedLocation {
  if (raw === undefined || raw === null) return { ok: true, location: null };
  const parsed = locationSchema.safeParse(raw);
  return parsed.success ? { ok: true, location: { lng: parsed.data.lng, lat: parsed.data.lat } } : { ok: false };
}

/** The location as a PostGIS geography point; coordinates are bound parameters, never inlined. */
export function locationPoint({ lng, lat }: Location): SQL {
  return sql`ST_SetSRID(ST_MakePoint(${lng}::float8, ${lat}::float8), 4326)::geography`;
}

/** The point lies inside the user's property; `ST_Covers` counts the border (and vertices) as inside. */
async function coveredByOwnedProperty(db: Database, userId: string, propertyId: string, location: Location) {
  const [row] = await db
    .select({ id: property.id })
    .from(property)
    .where(and(eq(property.id, propertyId), eq(property.userId, userId), sql`ST_Covers(${property.geom}, ${locationPoint(location)})`));
  return row !== undefined;
}

/**
 * A plot position is only saved inside the linked property of the user (CA10). Bad coordinates,
 * no property or a point outside it are "invalid": like a foreign property, nothing is saved and
 * the recorder reports `failed` while still returning the interpretation.
 */
export async function assertPlaceableLocation(db: Database, userId: string, propertyId: string | null, location: Location | null) {
  if (location === null) return;
  // Parsed again on purpose: this is the last gate before the database, whoever calls it.
  if (!parseLocation(location).ok || propertyId === null) throw new AccountError("invalid");
  if (!(await coveredByOwnedProperty(db, userId, propertyId, location))) throw new AccountError("invalid");
}

/** Every point lies inside the user's property, in one query; coordinates go as array parameters. */
async function allCoveredByOwnedProperty(db: Database, userId: string, propertyId: string, locations: Location[]) {
  const lngs = sql.param(locations.map((location) => location.lng));
  const lats = sql.param(locations.map((location) => location.lat));
  const allCovered = sql`(select bool_and(ST_Covers(${property.geom}, ST_SetSRID(ST_MakePoint(point.lng, point.lat), 4326)::geography))
    from unnest(${lngs}::float8[], ${lats}::float8[]) as point(lng, lat))`;
  const [row] = await db
    .select({ id: property.id })
    .from(property)
    .where(and(eq(property.id, propertyId), eq(property.userId, userId), sql`${allCovered} is true`));
  return row !== undefined;
}

/**
 * The batch form of `assertPlaceableLocation`, with the same answers: every non-null position must
 * be valid and inside the user's linked property, otherwise "invalid" and nothing is saved (CA03).
 */
export async function assertPlaceableLocations(db: Database, userId: string, propertyId: string | null, locations: (Location | null)[]) {
  const placed = locations.filter((location): location is Location => location !== null);
  if (placed.length === 0) return;
  // Parsed again on purpose: this is the last gate before the database, whoever calls it.
  if (propertyId === null || !placed.every((location) => parseLocation(location).ok)) throw new AccountError("invalid");
  if (!(await allCoveredByOwnedProperty(db, userId, propertyId, placed))) throw new AccountError("invalid");
}
