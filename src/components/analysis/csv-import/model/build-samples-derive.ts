import { parameters } from "@/reference-data";
import { stringifyNumber, type AnalysisFieldName, type AnalysisFormValues } from "../../analysis-form-model";
import { parseCsvNumber } from "./csv-number";

const DECIMALS = 4;

type Derivation = { values: AnalysisFormValues; calculated: AnalysisFieldName[] };

const round = (value: number): number => Number(value.toFixed(DECIMALS));

const isBlank = (text: string): boolean => text.trim() === "";

/** Carbon from organic matter (already in g/dm3); an informed carbon always prevails. */
export function deriveCarbon(values: AnalysisFormValues, organicMatter: number | null): Derivation {
  if (!isBlank(values.carbon) || organicMatter === null || organicMatter < 0) return { values, calculated: [] };
  const carbon = round(organicMatter / parameters.organicMatterToCarbon.divisor);
  return { values: { ...values, carbon: stringifyNumber(carbon) }, calculated: ["carbon"] };
}

type Resolved = { field: AnalysisFieldName; value: number };

/** Derives the third of Ca, Mg and Ca+Mg when exactly two are valid and the third is empty. */
export function deriveCalciumMagnesium(values: AnalysisFormValues): Derivation {
  const none = { values, calculated: [] };
  const { calcium, magnesium, calciumPlusMagnesium } = values;
  const ca = parseCsvNumber(calcium);
  const mg = parseCsvNumber(magnesium);
  const sum = parseCsvNumber(calciumPlusMagnesium);
  if ([ca, mg, sum].some((value) => value !== null && value < 0)) return none;
  let derived: Resolved | null = null;
  if (isBlank(calciumPlusMagnesium) && ca !== null && mg !== null) derived = { field: "calciumPlusMagnesium", value: ca + mg };
  else if (isBlank(calcium) && mg !== null && sum !== null) derived = { field: "calcium", value: sum - mg };
  else if (isBlank(magnesium) && ca !== null && sum !== null) derived = { field: "magnesium", value: sum - ca };
  if (derived === null || derived.value < 0) return none;
  return { values: { ...values, [derived.field]: stringifyNumber(round(derived.value)) }, calculated: [derived.field] };
}
