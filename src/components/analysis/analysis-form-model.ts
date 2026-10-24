import { ptBR } from "@/i18n/pt-BR";
import { formatNumber } from "@/lib/format";
import { clayBands, parameters } from "@/reference-data";
import { potassiumUnits } from "@/server/schemas/analysis";

const { common, analysis } = ptBR;
const labels = analysis.form.fields;
const units = common.units;

export const ANALYSIS_FIELDS = [
  "clayBand",
  "clayPercent",
  "sandPercent",
  "siltPercent",
  "phosphorus",
  "carbon",
  "phCaCl2",
  "aluminum",
  "potentialAcidity",
  "calciumPlusMagnesium",
  "calcium",
  "magnesium",
  "potassium",
  "potassiumUnit",
  "targetBaseSaturation",
] as const;

export type AnalysisFieldName = (typeof ANALYSIS_FIELDS)[number];

/** Raw form values, kept exactly as typed; the server parses comma decimals. */
export type AnalysisFormValues = Record<AnalysisFieldName, string>;

export type SelectOption = { value: string; label: string };

type BaseSpec = { name: AnalysisFieldName; label: string; hint?: string; required: boolean };

export type AnalysisFieldSpec =
  | (BaseSpec & { kind: "number"; unit?: string })
  | (BaseSpec & { kind: "select"; options: SelectOption[] });

export const TARGET_BASE_SATURATION_FIELD = "targetBaseSaturation" satisfies AnalysisFieldName;

const DEFAULT_POTASSIUM_UNIT = "cmolc/dm3" satisfies (typeof potassiumUnits)[number];

export function stringifyNumber(value: number): string {
  return formatNumber(value, "none");
}

/** Empty report, potassium in cmolc/dm³ and the reference V% target. */
export function initialAnalysisValues(): AnalysisFormValues {
  const values = Object.fromEntries(ANALYSIS_FIELDS.map((name) => [name, ""])) as AnalysisFormValues;
  return {
    ...values,
    potassiumUnit: DEFAULT_POTASSIUM_UNIT,
    targetBaseSaturation: stringifyNumber(parameters.liming.defaultTargetBaseSaturation),
  };
}

export function setAnalysisField(values: AnalysisFormValues, name: AnalysisFieldName, value: string): AnalysisFormValues {
  return { ...values, [name]: value };
}

/** Payload of the server action: every field as typed, numbers still as strings. */
export function toRawInput(values: AnalysisFormValues): Record<AnalysisFieldName, string> {
  return { ...values };
}

export function clayBandOptions(): SelectOption[] {
  return clayBands.map((band) => ({ value: band.key, label: common.clayBands[band.key] }));
}

export function potassiumUnitOptions(): SelectOption[] {
  return potassiumUnits.map((unit) => ({ value: unit, label: units[unit] }));
}

/** Fields of the report card, in display order. */
export function analysisFieldSpecs(): AnalysisFieldSpec[] {
  const cmolc = units["cmolc/dm3"];
  return [
    { kind: "select", name: "clayBand", label: labels.clayBand, options: clayBandOptions(), required: true },
    { kind: "number", name: "clayPercent", label: labels.clayPercent, unit: units.percent, hint: labels.clayPercentHint, required: false },
    { kind: "number", name: "sandPercent", label: labels.sandPercent, unit: units.percent, hint: labels.optionalHint, required: false },
    { kind: "number", name: "siltPercent", label: labels.siltPercent, unit: units.percent, hint: labels.optionalHint, required: false },
    { kind: "number", name: "phosphorus", label: labels.phosphorus, unit: units["mg/dm3"], hint: labels.phosphorusHint, required: true },
    { kind: "number", name: "carbon", label: labels.carbon, unit: units["g/dm3"], required: true },
    { kind: "number", name: "phCaCl2", label: labels.phCaCl2, required: true },
    { kind: "number", name: "aluminum", label: labels.aluminum, unit: cmolc, required: true },
    { kind: "number", name: "potentialAcidity", label: labels.potentialAcidity, unit: cmolc, required: true },
    {
      kind: "number",
      name: "calciumPlusMagnesium",
      label: labels.calciumPlusMagnesium,
      unit: cmolc,
      hint: labels.calciumPlusMagnesiumHint,
      required: false,
    },
    { kind: "number", name: "calcium", label: labels.calcium, unit: cmolc, required: false },
    { kind: "number", name: "magnesium", label: labels.magnesium, unit: cmolc, required: false },
    { kind: "number", name: "potassium", label: labels.potassium, required: true },
    { kind: "select", name: "potassiumUnit", label: labels.potassiumUnit, options: potassiumUnitOptions(), required: true },
    targetBaseSaturationSpec(),
  ];
}

/** V% target: shown in the report card and in the correction settings. */
export function targetBaseSaturationSpec(): AnalysisFieldSpec {
  return {
    kind: "number",
    name: TARGET_BASE_SATURATION_FIELD,
    label: labels.targetBaseSaturation,
    unit: units.percent,
    required: true,
  };
}
