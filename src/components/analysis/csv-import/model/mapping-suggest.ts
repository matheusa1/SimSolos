import { defaultUnitOf, emptyMapping } from "./mapping-columns";
import { MAPPING_ELEMENTS } from "./mapping-types";
import type { ColumnMapping, MappingElement } from "./mapping-types";

const SYNONYMS: Record<MappingElement, string[]> = {
  identification: ["ponto", "amostra", "id", "sample", "identificacao", "talhao"],
  clayPercent: ["argila", "clay"],
  sandPercent: ["areia", "sand"],
  siltPercent: ["silte", "silt"],
  phosphorus: ["p", "fosforo", "phosphorus"],
  carbon: ["c", "carbono", "carbon"],
  organicMatter: ["mo", "materiaorganica", "om"],
  phCaCl2: ["ph", "phcacl2"],
  aluminum: ["al", "aluminio"],
  potentialAcidity: ["h+al", "hal", "acidezpotencial"],
  calcium: ["ca", "calcio"],
  magnesium: ["mg", "magnesio"],
  calciumPlusMagnesium: ["ca+mg", "camg"],
  potassium: ["k", "potassio"],
};

/** Lowercase, no accents, no unit parentheses; keeps only letters, digits and "+". */
export function normalizeHeader(header: string): string {
  return header
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\([^)]*\)/g, "")
    .replace(/[^a-z0-9+]/g, "");
}

function elementOf(normalized: string): MappingElement | undefined {
  return MAPPING_ELEMENTS.find((element) => SYNONYMS[element].includes(normalized));
}

/** Suggests columns by recognizable header; each header and element is used at most once. */
export function suggestMapping(headers: readonly string[], delimiter: ColumnMapping["delimiter"]): ColumnMapping {
  const mapping = emptyMapping(delimiter);
  for (const header of headers) {
    const element = elementOf(normalizeHeader(header));
    if (!element || mapping.columns[element]) continue;
    mapping.columns[element] = { header, unit: defaultUnitOf(element) };
  }
  return mapping;
}
