import { numeric, timestamp } from "drizzle-orm/pg-core";

/** `numeric` mapped to JS numbers: values are written with `String(n)` and read back exactly. */
export const decimal = (name: string) => numeric(name, { mode: "number" });

export const timestampTz = (name: string) => timestamp(name, { withTimezone: true });
