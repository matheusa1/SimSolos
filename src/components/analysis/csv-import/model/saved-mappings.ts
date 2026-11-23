import { MAPPING_ELEMENTS, UNITS_BY_ELEMENT } from "./mapping-types";
import type { ColumnChoice, ColumnMapping, MappingElement, MappingUnit } from "./mapping-types";

export type SavedMapping = { name: string; mapping: ColumnMapping };

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const sameName = (a: string, b: string): boolean =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

function toChoice(element: MappingElement, raw: unknown): ColumnChoice | null {
  if (!isObject(raw) || typeof raw.header !== "string") return null;
  const units: readonly MappingUnit[] = UNITS_BY_ELEMENT[element];
  return units.includes(raw.unit as MappingUnit) ? { header: raw.header, unit: raw.unit as MappingUnit } : null;
}

function toColumns(raw: unknown): ColumnMapping["columns"] | null {
  if (!isObject(raw)) return null;
  const columns: ColumnMapping["columns"] = {};
  for (const [key, value] of Object.entries(raw)) {
    const element = MAPPING_ELEMENTS.find((known) => known === key);
    const choice = element && toChoice(element, value);
    if (!element || !choice) return null;
    columns[element] = choice;
  }
  return columns;
}

function toSavedMapping(raw: unknown): SavedMapping | null {
  if (!isObject(raw) || typeof raw.name !== "string" || raw.name.trim() === "") return null;
  if (!isObject(raw.mapping)) return null;
  const { delimiter, columns } = raw.mapping;
  if (delimiter !== "," && delimiter !== ";") return null;
  const validColumns = toColumns(columns);
  return validColumns && { name: raw.name, mapping: { delimiter, columns: validColumns } };
}

/** Keeps only well-formed entries; the first of each name (case-insensitive) wins. */
export function sanitizeSavedMappings(raw: unknown): SavedMapping[] {
  if (!Array.isArray(raw)) return [];
  const result: SavedMapping[] = [];
  for (const entry of raw) {
    const saved = toSavedMapping(entry);
    if (saved && !result.some((kept) => sameName(kept.name, saved.name))) result.push(saved);
  }
  return result;
}
