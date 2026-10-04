import type { ClayBand } from "./types";

/** Clay bands in percent clay, ascending: (null;15], (15;35], (35;60], (60;null). */
export const clayBands: ClayBand[] = [
  { key: "lte15", interval: { min: null, max: 15 } },
  { key: "gt15lte35", interval: { min: 15, max: 35 } },
  { key: "gt35lte60", interval: { min: 35, max: 60 } },
  { key: "gt60", interval: { min: 60, max: null } },
];
