import type { Sample } from "./sample-types";

/** Who can be placed on the map: any CSV sample, and a manual one only with complete data (CA12). */
export const isPlottable = (sample: Pick<Sample, "origin" | "status">): boolean =>
  sample.origin === "csv" || sample.status === "ok";
