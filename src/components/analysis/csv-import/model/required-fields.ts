import type { AnalysisFieldName } from "../../analysis-form-model";
import type { ColumnMapping, MappingElement } from "./mapping-types";
import type { MissingInfo } from "./sample-types";

/** Required form fields that map one to one to a column (carbon and Ca/Mg are handled apart). */
export const REQUIRED_DIRECT_FIELDS = [
  "clayPercent",
  "phosphorus",
  "phCaCl2",
  "aluminum",
  "potentialAcidity",
  "potassium",
] as const satisfies readonly (AnalysisFieldName & MappingElement)[];

export const CALCIUM_MAGNESIUM_FIELDS = ["calcium", "magnesium", "calciumPlusMagnesium"] as const;

/** Fields that need a value for the sample to be complete (Ca/Mg are checked as a group). */
export const REQUIRED_FORM_FIELDS = [...REQUIRED_DIRECT_FIELDS, "carbon"] as const;

const ORDER: readonly MissingInfo[] = [
  "clayPercent",
  "phosphorus",
  "carbon",
  "phCaCl2",
  "aluminum",
  "potentialAcidity",
  "potassium",
  "calciumMagnesium",
];

function isObtainable(info: MissingInfo, mapping: ColumnMapping): boolean {
  const has = (element: MappingElement) => mapping.columns[element] !== undefined;
  if (info === "carbon") return has("carbon") || has("organicMatter");
  if (info === "calciumMagnesium") return CALCIUM_MAGNESIUM_FIELDS.filter(has).length >= 2;
  return has(info);
}

export function missingRequired(mapping: ColumnMapping): MissingInfo[] {
  return ORDER.filter((info) => !isObtainable(info, mapping));
}
