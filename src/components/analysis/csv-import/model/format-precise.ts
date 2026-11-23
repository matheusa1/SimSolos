const PRECISE_DECIMALS = 10;

/**
 * Form text for an imported or converted value: pt-BR decimal comma, no grouping, and enough
 * decimals to keep the internal precision (only rounds away floating point noise).
 */
export function formatPrecise(value: number): string {
  return Number(value.toFixed(PRECISE_DECIMALS)).toFixed(PRECISE_DECIMALS).replace(/\.?0+$/, "").replace(".", ",");
}
