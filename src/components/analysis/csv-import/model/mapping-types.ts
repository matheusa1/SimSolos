export const MAPPING_ELEMENTS = [
  "identification",
  "clayPercent",
  "sandPercent",
  "siltPercent",
  "phosphorus",
  "carbon",
  "organicMatter",
  "phCaCl2",
  "aluminum",
  "potentialAcidity",
  "calcium",
  "magnesium",
  "calciumPlusMagnesium",
  "potassium",
] as const;

export type MappingElement = (typeof MAPPING_ELEMENTS)[number];

/** Stable ids, safe to persist inside a saved mapping. */
export type MappingUnit = "cmolc/dm3" | "mmolc/dm3" | "mg/dm3" | "g/dm3" | "g/kg" | "percent" | "none";

const TEXTURE = ["percent", "g/kg"] as const;
const CHARGE = ["cmolc/dm3", "mmolc/dm3"] as const;
const ORGANIC = ["g/dm3", "g/kg", "percent"] as const;

/** The first unit of each list is the element default. */
export const UNITS_BY_ELEMENT: Record<MappingElement, readonly [MappingUnit, ...MappingUnit[]]> = {
  identification: ["none"],
  clayPercent: TEXTURE,
  sandPercent: TEXTURE,
  siltPercent: TEXTURE,
  phosphorus: ["mg/dm3"],
  carbon: ORGANIC,
  organicMatter: ORGANIC,
  phCaCl2: ["none"],
  aluminum: CHARGE,
  potentialAcidity: CHARGE,
  calcium: CHARGE,
  magnesium: CHARGE,
  calciumPlusMagnesium: CHARGE,
  potassium: ["cmolc/dm3", "mmolc/dm3", "mg/dm3"],
};

export type ColumnChoice = { header: string; unit: MappingUnit };

/** Columns are referenced by header name so a saved mapping can be reapplied. */
export type ColumnMapping = {
  delimiter: "," | ";";
  columns: Partial<Record<MappingElement, ColumnChoice>>;
};
