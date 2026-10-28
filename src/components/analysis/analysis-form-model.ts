import { ptBR } from "@/i18n/pt-BR";
import { clayBandOf } from "@/agronomy/classification";
import { formatNumber } from "@/lib/format";
import { parameters } from "@/reference-data";
import { potassiumUnits } from "@/server/schemas/analysis";

const { common, analysis } = ptBR;
const labels = analysis.form.fields;
const units = common.units;

export const ANALYSIS_FIELDS = [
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

/** Client-side prefill only; server validation remains the source of truth. */
export function phosphorusTargetFromTexture(values: AnalysisFormValues): string | null {
  const clayPercent = clayPercentFromTexture(values);
  if (clayPercent === null) return null;
  const clayBand = clayBandOf(clayPercent);
  if (clayBand === null) return null;
  return stringifyNumber(parameters.nutrientTargets.byClayBand[clayBand].phosphorusMgDm3);
}

/** Derived display value, using the same texture identity validated on the server. */
export function clayPercentFromTexture(values: AnalysisFormValues): number | null {
  const sand = parseTexturePercent(values.sandPercent);
  const silt = parseTexturePercent(values.siltPercent);
  return sand === null || silt === null || sand + silt > 100 ? null : 100 - sand - silt;
}

function parseTexturePercent(value: string): number | null {
  if (value.trim() === "" || (value.includes(",") && value.includes("."))) return null;
  const parsed = Number(value.replace(",", "."));
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= 100 ? parsed : null;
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

export function potassiumUnitOptions(): SelectOption[] {
  return potassiumUnits.map((unit) => ({ value: unit, label: units[unit] }));
}

/** Fields of the report card, in display order. */
export function analysisFieldSpecs(): AnalysisFieldSpec[] {
  const cmolc = units["cmolc/dm3"];
  return [
    { kind: "number", name: "sandPercent", label: labels.sandPercent, unit: units.percent, required: true },
    { kind: "number", name: "siltPercent", label: labels.siltPercent, unit: units.percent, required: true },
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
