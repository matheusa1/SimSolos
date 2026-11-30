import { pgEnum } from "drizzle-orm/pg-core";
import { potassiumUnits } from "@/server/schemas/analysis";

export const potassiumUnitEnum = pgEnum("potassium_unit", potassiumUnits);

export const csvDelimiterEnum = pgEnum("csv_delimiter", [",", ";"]);
