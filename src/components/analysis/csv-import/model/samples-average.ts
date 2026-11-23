import {
  ANALYSIS_FIELDS,
  initialAnalysisValues,
  type AnalysisFieldName,
  type AnalysisFormValues,
} from "../../analysis-form-model";
import { parseCsvNumber } from "./csv-number";
import { formatPrecise } from "./format-precise";
import type { Sample } from "./sample-types";

export type SamplesAverage = {
  available: boolean;
  values: AnalysisFormValues;
  used: number;
  ignored: number;
  total: number;
};

const AVERAGE_DECIMALS = 4;
const NON_NUMERIC_FIELDS: readonly AnalysisFieldName[] = ["potassiumUnit", "targetBaseSaturation"];
const NUMERIC_FIELDS = ANALYSIS_FIELDS.filter((name) => !NON_NUMERIC_FIELDS.includes(name));

function roundAverage(value: number): number {
  const factor = 10 ** AVERAGE_DECIMALS;
  return Math.round(value * factor) / factor;
}

/** Mean of the valid numbers of a field, as form text; empty when no sample has one. */
function averageField(samples: readonly Sample[], name: AnalysisFieldName): string {
  const numbers = samples.map((sample) => parseCsvNumber(sample.values[name])).filter((value) => value !== null);
  if (numbers.length === 0) return "";
  const sum = numbers.reduce((total, value) => total + value, 0);
  return formatPrecise(roundAverage(sum / numbers.length));
}

function averageValues(used: readonly Sample[], currentTargetBaseSaturation: string): AnalysisFormValues {
  const values = { ...initialAnalysisValues(), targetBaseSaturation: currentTargetBaseSaturation };
  for (const name of NUMERIC_FIELDS) values[name] = averageField(used, name);
  values.potassiumUnit = used[0]?.values.potassiumUnit ?? values.potassiumUnit;
  return values;
}

/** Field by field mean of the samples with status "ok"; the others are only counted. */
export function averageSamples(samples: readonly Sample[], currentTargetBaseSaturation: string): SamplesAverage {
  const used = samples.filter((sample) => sample.status === "ok");
  const counts = { used: used.length, ignored: samples.length - used.length, total: samples.length };
  const values = averageValues(used, currentTargetBaseSaturation);
  return { available: used.length > 0, values, ...counts };
}
