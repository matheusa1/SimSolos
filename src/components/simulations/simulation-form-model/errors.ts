import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import type { FieldErrors } from "@/server/schemas/parse";
import type { FormValues } from "./types";

const { simulations } = ptBR;

/** Errors of a server-side field path ("target", "products.1.prnt"). */
export function errorsAt(fieldErrors: FieldErrors, path: string): string[] | undefined {
  return fieldErrors[path];
}

/** Product errors are keyed by the product position in the submitted list. */
export function productErrorPath(submittedIds: readonly string[], productId: string, name: string): string {
  return `products.${submittedIds.indexOf(productId)}.${name}`;
}

const PRODUCT_FIELD_PATH = /^products\.\d+\.(?!productId$)[^.]+$/;

/** Messages not tied to a visible field (list size, unknown or repeated product, structural). */
function generalMessages(fieldErrors: FieldErrors, fieldNames: readonly string[]): string[] {
  const visible = new Set(fieldNames);
  const general = Object.entries(fieldErrors)
    .filter(([path]) => !visible.has(path) && !PRODUCT_FIELD_PATH.test(path))
    .flatMap(([, messages]) => messages);
  return Array.from(new Set(general));
}

export type ErrorSummary = { fieldsText: string | null; messages: string[] };

/** Summary of a failed submission; field names are the keys of the form values. */
export function errorSummary(fieldErrors: FieldErrors, values: FormValues): ErrorSummary | null {
  const fieldNames = Object.keys(values);
  const paths = Object.keys(fieldErrors);
  if (paths.length === 0) return null;
  const fieldCount = paths.filter((path) => fieldNames.includes(path) || PRODUCT_FIELD_PATH.test(path)).length;
  return { fieldsText: fieldsText(fieldCount), messages: generalMessages(fieldErrors, fieldNames) };
}

function fieldsText(count: number): string | null {
  if (count === 0) return null;
  if (count === 1) return simulations.errors.fieldsOne;
  return fillTemplate(simulations.errors.fieldsMany, { count });
}
