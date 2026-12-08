import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import type { Database } from "../database";
import { analysis, analysisCorrection, csvTemplate, property, sampling, user } from "../schema";

type AnalysisInsert = typeof analysis.$inferInsert;
type CorrectionInsert = typeof analysisCorrection.$inferInsert;

/** Inserts a confirmed account and returns its id. Test-only. */
export async function insertUser(db: Database): Promise<string> {
  const id = randomUUID();
  await db.insert(user).values({ id, name: "Test User", email: `${id}@example.com`, emailVerified: true });
  return id;
}

export function analysisValues(userId: string, overrides: Partial<AnalysisInsert> = {}): AnalysisInsert {
  return {
    userId,
    clayPercent: 35,
    phosphorusMgDm3: 8,
    carbonGDm3: 20,
    phCaCl2: 4.8,
    aluminum: 0.3,
    potentialAcidity: 5.2,
    potassium: 0.15,
    potassiumUnit: "cmolc/dm3",
    targetBaseSaturation: 70,
    rulesVersion: "test",
    contentHash: randomUUID(),
    ...overrides,
  };
}

export async function insertAnalysis(db: Database, userId: string, overrides: Partial<AnalysisInsert> = {}) {
  const [row] = await db.insert(analysis).values(analysisValues(userId, overrides)).returning();
  if (!row) throw new Error("analysis not inserted");
  return row;
}

export function correctionValues(analysisId: string): CorrectionInsert {
  return {
    analysisId,
    limeProductId: "dolomitic",
    limePrnt: 80,
    limeCaoPercent: 30,
    limeMgoPercent: 15,
    phosphorusProductId: "triple-superphosphate",
    phosphorusP2o5Percent: 41,
    phosphorusEfficiencyPercent: 70,
    potassiumProductId: "potassium-chloride",
    potassiumK2oPercent: 58,
    potassiumEfficiencyPercent: 70,
  };
}

export async function insertCsvTemplate(db: Database, userId: string, name = "Lab A") {
  const [row] = await db.insert(csvTemplate).values({ userId, name, delimiter: ";" }).returning();
  if (!row) throw new Error("csv template not inserted");
  return row;
}

/** Roughly 100 ha square near the equator, as WKT. */
export const SQUARE_POLYGON_WKT = "POLYGON((0 0, 0 0.009, 0.009 0.009, 0.009 0, 0 0))";

type PropertyFixture = { name?: string; wkt?: string; areaHa?: number };

export function propertyValues(userId: string, { name = "Farm A", wkt = SQUARE_POLYGON_WKT, areaHa = 100 }: PropertyFixture = {}) {
  return { userId, name, areaHa, geom: sql<string>`ST_GeogFromText(${wkt})` };
}

export async function insertProperty(db: Database, userId: string, fixture: PropertyFixture = {}) {
  const [row] = await db.insert(property).values(propertyValues(userId, fixture)).returning();
  if (!row) throw new Error("property not inserted");
  return row;
}

export async function insertSampling(db: Database, userId: string, propertyId: string | null = null) {
  const [row] = await db.insert(sampling).values({ userId, propertyId, name: "Samples", fileName: "samples.csv" }).returning();
  if (!row) throw new Error("sampling not inserted");
  return row;
}

export function samplingSampleValues(samplingId: string, position: number) {
  return {
    samplingId,
    position,
    clientId: `sample-${position}`,
    name: `Sample ${position}`,
    status: "ok" as const,
    origin: "csv" as const,
    values: { clayPercent: "35" },
    calculated: [],
  };
}

/** Postgres SQLSTATE of a rejected query (drizzle wraps the driver error in `cause`). */
export async function pgErrorCode(query: PromiseLike<unknown>): Promise<string | undefined> {
  try {
    await query;
    return undefined;
  } catch (error) {
    const cause = (error as { cause?: { code?: string } }).cause;
    return cause?.code ?? (error as { code?: string }).code;
  }
}

export const PG_UNIQUE_VIOLATION = "23505";
export const PG_NOT_NULL_VIOLATION = "23502";
export const PG_FOREIGN_KEY_VIOLATION = "23503";
export const PG_INVALID_TEXT_REPRESENTATION = "22P02";
export const PG_INVALID_PARAMETER_VALUE = "22023";
