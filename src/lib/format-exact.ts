const EXPONENT_PATTERN = /^(-?)(\d)(?:\.(\d+))?e([+-]\d+)$/;

/** Rewrites the exponent notation of `String(number)` as plain digits, moving only the point. */
function withoutExponent(text: string): string {
  const match = EXPONENT_PATTERN.exec(text);
  if (!match) return text;
  const [, sign = "", first = "", rest = "", exponent = "0"] = match;
  const digits = first + rest;
  const point = 1 + Number(exponent);
  if (point <= 0) return `${sign}0.${"0".repeat(-point)}${digits}`;
  return `${sign}${digits.padEnd(point, "0")}`;
}

/**
 * Lossless form text of a number: pt-BR decimal comma, no grouping and no exponent. Unlike the
 * display formatters it never rounds, so the server parses it back to exactly the same value.
 */
export function formatExact(value: number): string {
  return withoutExponent(String(value)).replace(".", ",");
}
