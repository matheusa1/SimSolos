import { ptBR } from "@/i18n/pt-BR";
import { clayBandOf } from "@/agronomy/classification";
import { fillTemplate } from "@/lib/format";
import { formatExact } from "@/lib/format-exact";
import { parameters } from "@/reference-data";
import { potassiumUnits } from "@/server/schemas/analysis";
import { bounds, numberField } from "@/server/schemas/fields";

const { common, analysis } = ptBR;
const labels = analysis.form.fields;
const units = common.units;

export const ANALYSIS_FIELDS = [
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

/** Form text of a stored or catalog number; lossless, so a reopened analysis is not altered. */
export function stringifyNumber(value: number): string {
  return formatExact(value);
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

const clayPercentSchema = numberField(bounds.percent);

/** Clay band that follows from the typed clay content, or the field's purpose while it is not a valid %. */
export function clayPercentHint(clayPercent: string): string {
  const parsed = clayPercentSchema.safeParse(clayPercent);
  const band = parsed.success ? clayBandOf(parsed.data) : null;
  if (band === null) return labels.clayPercentHint;
  return fillTemplate(labels.clayBandDerived, { band: common.clayBands[band] });
}

export function potassiumUnitOptions(): SelectOption[] {
  return potassiumUnits.map((unit) => ({ value: unit, label: units[unit] }));
}

/** Fields of the report card, in display order; the clay hint follows the typed clay content. */
export function analysisFieldSpecs(clayPercent = ""): AnalysisFieldSpec[] {
  const cmolc = units["cmolc/dm3"];
  return [
    { kind: "number", name: "clayPercent", label: labels.clayPercent, unit: units.percent, hint: clayPercentHint(clayPercent), required: true },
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
