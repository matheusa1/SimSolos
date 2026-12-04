import { customType, numeric, timestamp } from "drizzle-orm/pg-core";

/** `numeric` mapped to JS numbers: values are written with `String(n)` and read back exactly. */
export const decimal = (name: string) => numeric(name, { mode: "number" });

export const timestampTz = (name: string) => timestamp(name, { withTimezone: true });

/** PostGIS geography of one geometry type in WGS 84. Values travel as raw driver strings; spatial logic stays in SQL. */
const geography = (geometryType: "Point" | "Polygon") =>
  customType<{ data: string; driverData: string }>({ dataType: () => `geography(${geometryType},4326)` });

export const geographyPolygon = geography("Polygon");

export const geographyPoint = geography("Point");
