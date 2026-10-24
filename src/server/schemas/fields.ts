import { z } from "zod";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "./messages";

const messages = ptBR.validation;

export type NumberBounds = {
  min?: number;
  /** Defaults to true. */
  minInclusive?: boolean;
  max?: number;
  /** Defaults to true. */
  maxInclusive?: boolean;
};

/** Common bound presets. */
export const bounds = {
  nonNegative: { min: 0 },
  positive: { min: 0, minInclusive: false },
  percent: { min: 0, max: 100 },
  positivePercent: { min: 0, minInclusive: false, max: 100 },
} as const satisfies Record<string, NumberBounds>;

const DECIMAL_PATTERN = /^[+-]?(\d+(\.\d+)?|\.\d+)$/;

type Parsed = { kind: "empty" } | { kind: "invalid" } | { kind: "number"; value: number };

/** Blank input: missing, null or whitespace-only text. */
export function isBlank(raw: unknown): boolean {
  return raw === undefined || raw === null || (typeof raw === "string" && raw.trim() === "");
}

/** Reads a number typed in pt-BR ("3,28") or with a dot ("3.28"); mixed separators are ambiguous. */
function parseNumber(raw: unknown): Parsed {
  if (isBlank(raw)) return { kind: "empty" };
  if (typeof raw === "number") return Number.isFinite(raw) ? { kind: "number", value: raw } : { kind: "invalid" };
  if (typeof raw !== "string") return { kind: "invalid" };
  const text = raw.trim();
  if (text.includes(".") && text.includes(",")) return { kind: "invalid" };
  const normalized = text.replace(",", ".");
  if (!DECIMAL_PATTERN.test(normalized)) return { kind: "invalid" };
  const value = Number(normalized);
  return Number.isFinite(value) ? { kind: "number", value } : { kind: "invalid" };
}

function boundsViolation(value: number, bounds: NumberBounds): string | null {
  const { min, max, minInclusive = true, maxInclusive = true } = bounds;
  if (min !== undefined && (minInclusive ? value < min : value <= min)) {
    return fillTemplate(minInclusive ? messages.mustBeAtLeast : messages.mustBeGreaterThan, { min });
  }
  if (max !== undefined && (maxInclusive ? value > max : value >= max)) {
    return fillTemplate(maxInclusive ? messages.mustBeAtMost : messages.mustBeLessThan, { max });
  }
  return null;
}

function numberParser(bounds: NumberBounds, required: boolean) {
  return z.unknown().transform((raw, ctx): number | undefined => {
    const parsed = parseNumber(raw);
    if (parsed.kind === "empty") {
      if (!required) return undefined;
      ctx.addIssue({ code: "custom", message: messages.required });
      return z.NEVER;
    }
    if (parsed.kind === "invalid") {
      ctx.addIssue({ code: "custom", message: messages.notANumber });
      return z.NEVER;
    }
    const violation = boundsViolation(parsed.value, bounds);
    if (violation) {
      ctx.addIssue({ code: "custom", message: violation });
      return z.NEVER;
    }
    return parsed.value;
  });
}

/** Required number accepting numbers or numeric strings (pt-BR comma or dot decimals). */
export function numberField(bounds: NumberBounds = {}) {
  return numberParser(bounds, true).pipe(z.number());
}

/** Optional number: empty input (blank string, null, undefined) becomes `undefined`. */
export function optionalNumberField(bounds: NumberBounds = {}) {
  return numberParser(bounds, false).pipe(z.number().optional()).optional();
}

/** Required choice among fixed options; blank input is reported as missing. */
export function enumField<const T extends readonly [string, ...string[]]>(
  options: T,
  { requiredMessage = messages.required }: { requiredMessage?: string } = {},
) {
  return z.unknown().transform((raw, ctx): T[number] => {
    if (isBlank(raw)) {
      ctx.addIssue({ code: "custom", message: requiredMessage });
      return z.NEVER;
    }
    if (typeof raw !== "string" || !options.includes(raw)) {
      ctx.addIssue({ code: "custom", message: messages.invalidOption });
      return z.NEVER;
    }
    return raw;
  });
}
