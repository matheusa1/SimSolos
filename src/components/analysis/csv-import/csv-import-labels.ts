import { ptBR } from "@/i18n/pt-BR";
import type { MappingElement, MappingUnit } from "./model/mapping-types";
import type { MissingInfo } from "./model/sample-types";

const texts = ptBR.csvImport.columns;

const ELEMENT_KEYS = {
  identification: "sampleId",
  clayPercent: "clay",
  sandPercent: "sand",
  siltPercent: "silt",
  phosphorus: "phosphorus",
  carbon: "carbon",
  organicMatter: "organicMatter",
  phCaCl2: "phCaCl2",
  aluminum: "aluminum",
  potentialAcidity: "potentialAcidity",
  calcium: "calcium",
  magnesium: "magnesium",
  calciumPlusMagnesium: "calciumPlusMagnesium",
  potassium: "potassium",
} as const satisfies Record<MappingElement, keyof typeof texts.elements>;

const UNIT_KEYS = {
  "cmolc/dm3": "cmolcDm3",
  "mmolc/dm3": "mmolcDm3",
  "mg/dm3": "mgDm3",
  "g/dm3": "gDm3",
  "g/kg": "gKg",
  percent: "percent",
} as const;

export const elementLabel = (element: MappingElement): string => texts.elements[ELEMENT_KEYS[element]];

export function unitLabel(unit: MappingUnit): string {
  return unit === "none" ? "" : texts.units[UNIT_KEYS[unit]];
}

export const missingInfoLabel = (info: MissingInfo): string => texts.missingInfo[info];
