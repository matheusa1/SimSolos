import { analysisInputSchema } from "@/server/schemas/analysis";
import type { AnalysisFieldName, AnalysisFormValues } from "../../analysis-form-model";
import { CALCIUM_MAGNESIUM_FIELDS, REQUIRED_FORM_FIELDS } from "./required-fields";
import type { SampleStatus } from "./sample-types";

const isFilled = (values: AnalysisFormValues, field: AnalysisFieldName): boolean => values[field].trim() !== "";

/** Out-of-bounds or malformed values; empty fields are only incompleteness. */
function hasInvalidFilledField(values: AnalysisFormValues): boolean {
  const result = analysisInputSchema.safeParse(values);
  if (result.success) return false;
  return result.error.issues.some((issue) => isFilled(values, issue.path[0] as AnalysisFieldName));
}

function isIncomplete(values: AnalysisFormValues): boolean {
  const missingField = REQUIRED_FORM_FIELDS.some((field) => !isFilled(values, field));
  const calciumMagnesium = CALCIUM_MAGNESIUM_FIELDS.filter((field) => isFilled(values, field));
  return missingField || calciumMagnesium.length < 2;
}

export function statusOf(values: AnalysisFormValues, hasNonNumericText: boolean): SampleStatus {
  if (hasNonNumericText || hasInvalidFilledField(values)) return "error";
  return isIncomplete(values) ? "incomplete" : "ok";
}
