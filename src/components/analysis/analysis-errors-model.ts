import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import type { AnalysisFieldErrors } from "@/server/analysis/interpret-analysis";
import type { FieldErrors } from "@/server/schemas/parse";
import { ANALYSIS_FIELDS } from "./analysis-form-model";
import { CONFIG_SECTIONS, PRODUCT_ID_FIELD, configParamSpecs, configErrorPath } from "./correction-config-model";

const texts = ptBR.analysis;

export const NO_ANALYSIS_ERRORS: AnalysisFieldErrors = { input: {}, config: {} };

export type ErrorTarget = "input" | "config";

/** Errors of a server-side field path ("phosphorus", "lime.prnt"). */
export function errorsAt(fieldErrors: FieldErrors, path: string): string[] | undefined {
  return fieldErrors[path];
}

function hasErrors(fieldErrors: FieldErrors): boolean {
  return Object.keys(fieldErrors).length > 0;
}

export function hasConfigErrors(fieldErrors: AnalysisFieldErrors): boolean {
  return hasErrors(fieldErrors.config);
}

/** Summary that receives focus after a failed submission: the form one first, then the settings one. */
export function firstErrorTarget(fieldErrors: AnalysisFieldErrors): ErrorTarget | null {
  if (hasErrors(fieldErrors.input)) return "input";
  if (hasErrors(fieldErrors.config)) return "config";
  return null;
}

function uniqueMessages(fieldErrors: FieldErrors, visiblePaths: ReadonlySet<string>): string[] {
  const messages = Object.entries(fieldErrors)
    .filter(([path]) => !visiblePaths.has(path))
    .flatMap(([, list]) => list);
  return Array.from(new Set(messages));
}

const INPUT_PATHS: ReadonlySet<string> = new Set(ANALYSIS_FIELDS);

const CONFIG_PATHS: ReadonlySet<string> = new Set(
  CONFIG_SECTIONS.flatMap((section) => [
    configErrorPath(section, PRODUCT_ID_FIELD),
    ...configParamSpecs(section).map((spec) => configErrorPath(section, spec.name)),
  ]),
);

export type InputErrorSummary = { fieldsText: string | null; messages: string[] };

/** Summary of the report errors; messages not tied to a visible field are listed. */
export function inputErrorSummary(fieldErrors: AnalysisFieldErrors): InputErrorSummary | null {
  const errors = fieldErrors.input;
  if (!hasErrors(errors)) return null;
  const fieldCount = Object.keys(errors).filter((path) => INPUT_PATHS.has(path)).length;
  return { fieldsText: fieldsText(fieldCount), messages: uniqueMessages(errors, INPUT_PATHS) };
}

/** Settings messages not tied to a field of the modal (structural errors). */
export function configGeneralMessages(fieldErrors: AnalysisFieldErrors): string[] {
  return uniqueMessages(fieldErrors.config, CONFIG_PATHS);
}

function fieldsText(count: number): string | null {
  if (count === 0) return null;
  if (count === 1) return texts.form.errors.fieldsOne;
  return fillTemplate(texts.form.errors.fieldsMany, { count });
}
