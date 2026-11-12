import type { Unit, Interval } from "@/agronomy/types";
import type { ValueFormatter } from "@/agronomy/trace";
import { ptBR } from "@/i18n/pt-BR";

const decimalPlaces: Record<Unit, number | "variable"> = {
  "cmolc/dm3": 2,
  "mg/dm3": 1,
  "g/dm3": 1,
  percent: 1,
  "t/ha": 2,
  "kg/ha": 0,
  cm: 0,
  pH: 1,
  none: "variable",
};

/** Fixed decimal places shown for a unit; null when the unit shows a variable number of places. */
export function unitDecimalPlaces(unit: Unit): number | null {
  const places = decimalPlaces[unit];
  return places === "variable" ? null : places;
}

/**
 * Format a number in pt-BR locale with appropriate decimal places by unit.
 * Values that round to zero never carry a minus sign.
 */
export function formatNumber(value: number, unit: Unit): string {
  const places = decimalPlaces[unit];
  const fractionDigits = places === "variable" ? { minimumFractionDigits: 0, maximumFractionDigits: 4 } : { minimumFractionDigits: places, maximumFractionDigits: places };

  const useGrouping = unit === "kg/ha" || unit === "t/ha";

  const formatted = new Intl.NumberFormat("pt-BR", {
    ...fractionDigits,
    useGrouping,
  }).format(value);

  // A value that rounds to zero never shows a minus sign ("-0,00" -> "0,00").
  return formatted.replace(/^-(?=0(,0+)?$)/, "");
}

/**
 * Format value and unit as "number unit", with special handling for some units.
 */
export function formatQuantity(value: number, unit: Unit): string {
  const number = formatNumber(value, unit);
  const label = ptBR.common.units[unit];

  if (label === "" || label === undefined) return number;
  // pt-BR writes percentages attached to the number ("34,6%").
  if (unit === "percent") return `${number}${label}`;
  return `${number} ${label}`;
}

/**
 * Format an interval as "(min; max]" style in Portuguese.
 */
export function formatInterval(interval: Interval, unit: Unit): string {
  const { min, max } = interval;
  const formatted = { min: min !== null ? formatNumber(min, unit) : null, max: max !== null ? formatNumber(max, unit) : null };

  if (formatted.min === null) return `≤ ${formatted.max}`;
  if (formatted.max === null) return `> ${formatted.min}`;
  return `> ${formatted.min} e ≤ ${formatted.max}`;
}

/**
 * ValueFormatter for renderSubstitution in trace.
 */
export const formatValueForTrace: ValueFormatter = formatNumber;

/**
 * Fill template with placeholders.
 */
export function fillTemplate(template: string, params: Record<string, string | number>): string {
  return template.replace(/\{([^}]+)\}/g, (_match, key) => {
    const value = params[key];
    return value !== undefined ? String(value) : _match;
  });
}

/**
 * Get Portuguese label for a step key, falling back to the key itself.
 */
export function stepLabel(key: string): string {
  const steps = ptBR.trace?.steps || {};
  return (steps as Record<string, string>)[key] || key;
}

/**
 * Get Portuguese note text with template filling and number formatting.
 */
export function noteText(key: string, params: Record<string, string | number> = {}): string {
  const notes = ptBR.trace?.notes || {};
  const template = (notes as Record<string, string>)[key];

  if (!template) return key;

  const formattedParams: Record<string, string> = {};
  for (const [name, value] of Object.entries(params)) {
    formattedParams[name] = typeof value === "number" ? formatNumber(value, "none") : translateParam(name, value);
  }

  return fillTemplate(template, formattedParams);
}

const paramDictionaries: Record<string, Record<string, string>> = {
  attribute: ptBR.common.attributes,
  classKey: ptBR.common.classes,
  clayBand: ptBR.common.classes,
  criterion: ptBR.trace.gypsumCriteria,
  met: ptBR.trace.booleans,
};

/** Text params carry English keys (attribute, class, criterion…); show their Portuguese labels. */
function translateParam(name: string, value: string): string {
  return paramDictionaries[name]?.[value] ?? value;
}
