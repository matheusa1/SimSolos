import type { z } from "zod";
import { ptBR } from "@/i18n/pt-BR";

/** Field errors keyed by dot path ("lime.prnt", "products.1.prnt"); the root is "". */
export type FieldErrors = Record<string, string[]>;

export type ParseResult<T> = { ok: true; data: T } | { ok: false; fieldErrors: FieldErrors };

/** Custom issues already carry pt-BR messages; zod built-in ones (structural) get a generic one. */
function messageOf(issue: z.core.$ZodIssue): string {
  return issue.code === "custom" ? issue.message : ptBR.validation.invalidInput;
}

/** Validates untrusted input, returning typed data or pt-BR messages per field path. */
export function parseInput<S extends z.ZodType>(schema: S, raw: unknown): ParseResult<z.output<S>> {
  const result = schema.safeParse(raw);
  if (result.success) return { ok: true, data: result.data };
  const fieldErrors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const key = issue.path.map(String).join(".");
    (fieldErrors[key] ??= []).push(messageOf(issue));
  }
  return { ok: false, fieldErrors };
}
