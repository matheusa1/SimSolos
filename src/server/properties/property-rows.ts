import { sql, type SQL } from "drizzle-orm";
import type { Database } from "@/server/db/database";
import { property } from "@/server/db/schema";
import type { GeoJsonPolygon, PropertyInput } from "./property-input";

const PG_UNIQUE_VIOLATION = "23505";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SQUARE_METERS_PER_HECTARE = 10_000;

/** Columns a property is listed with; the geometry never leaves the database. */
export const summaryColumns = {
  id: property.id,
  name: property.name,
  municipality: property.municipality,
  notes: property.notes,
  areaHa: property.areaHa,
  createdAt: property.createdAt,
};

/** The stored polygon as GeoJSON text (lng/lat), read only when a map needs to draw it. */
export const geoJsonColumn = sql<string>`ST_AsGeoJSON(${property.geom}::geometry)`;

/** Malformed ids never reach the database, so they answer like any missing property. */
export function isPropertyId(raw: string): boolean {
  return UUID_PATTERN.test(raw);
}

/** Drizzle wraps the driver error in `cause`; both carry the Postgres SQLSTATE in `code`. */
export function isUniqueViolation(error: unknown): boolean {
  const { code, cause } = (error ?? {}) as { code?: unknown; cause?: { code?: unknown } };
  return code === PG_UNIQUE_VIOLATION || cause?.code === PG_UNIQUE_VIOLATION;
}

/** WGS 84 geometry of the polygon; GeoJSON has no CRS member, so the SRID is set explicitly. */
function geometryOf(polygon: GeoJsonPolygon): SQL {
  return sql`ST_SetSRID(ST_GeomFromGeoJSON(${JSON.stringify(polygon)}::text), 4326)`;
}

/**
 * PostGIS validity (OGC rules), stricter than the structural checks done on the input.
 * Selects from a one-row derived table: `execute` is untyped on the driver-agnostic handle.
 */
export async function isValidPolygon(db: Database, polygon: GeoJsonPolygon): Promise<boolean> {
  const valid = sql<boolean>`ST_IsValid(${geometryOf(polygon)})`;
  const [row] = await db.select({ valid }).from(sql`(values (1)) as probe`);
  return row?.valid === true;
}

/** Stores the polygon as geography and lets PostGIS compute its area in the same statement. */
export async function insertProperty(db: Database, userId: string, input: PropertyInput) {
  const geom = sql`${geometryOf(input.polygon)}::geography`;
  const areaHa = sql<number>`ST_Area(${geom}) / ${SQUARE_METERS_PER_HECTARE}`;
  const values = { userId, name: input.name.trim(), municipality: input.municipality, notes: input.notes, geom, areaHa };
  const [row] = await db.insert(property).values(values).returning(summaryColumns);
  if (!row) throw new Error("property not inserted");
  return row;
}
