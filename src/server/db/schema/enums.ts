import { pgEnum } from "drizzle-orm/pg-core";
import { potassiumUnits } from "@/server/schemas/analysis";

export const potassiumUnitEnum = pgEnum("potassium_unit", potassiumUnits);

export const csvDelimiterEnum = pgEnum("csv_delimiter", [",", ";"]);

/** Situation of one CSV sample when the sampling was saved (mirrors the import wizard's `SampleStatus`). */
export const samplingSampleStatusEnum = pgEnum("sampling_sample_status", ["ok", "incomplete", "error"]);
