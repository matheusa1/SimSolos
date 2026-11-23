import { UNITS_BY_ELEMENT } from "./mapping-types";
import type { ColumnMapping, MappingElement, MappingUnit } from "./mapping-types";

export function defaultUnitOf(element: MappingElement): MappingUnit {
  return UNITS_BY_ELEMENT[element][0];
}

function accepts(element: MappingElement, unit: MappingUnit): boolean {
  return UNITS_BY_ELEMENT[element].includes(unit);
}

export function emptyMapping(delimiter: ColumnMapping["delimiter"]): ColumnMapping {
  return { delimiter, columns: {} };
}

/** `null` header means "do not inform". Keeps the current unit when still valid. */
export function setColumn(
  mapping: ColumnMapping,
  element: MappingElement,
  header: string | null,
  unit?: MappingUnit,
): ColumnMapping {
  const { [element]: current, ...rest } = mapping.columns;
  if (header === null) return { ...mapping, columns: rest };
  const wanted = unit ?? current?.unit;
  const chosen = wanted && accepts(element, wanted) ? wanted : defaultUnitOf(element);
  return { ...mapping, columns: { ...rest, [element]: { header, unit: chosen } } };
}

/** Returns the same mapping when the unit is invalid or the element has no column. */
export function setUnit(mapping: ColumnMapping, element: MappingElement, unit: MappingUnit): ColumnMapping {
  const current = mapping.columns[element];
  if (!current || !accepts(element, unit)) return mapping;
  return { ...mapping, columns: { ...mapping.columns, [element]: { ...current, unit } } };
}

export function columnIndexOf(headers: readonly string[], header: string): number {
  return headers.indexOf(header);
}
