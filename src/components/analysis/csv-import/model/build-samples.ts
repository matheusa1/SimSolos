import { fillTemplate } from "@/lib/format";
import { ptBR } from "@/i18n/pt-BR";
import { initialAnalysisValues, type AnalysisFieldName, type AnalysisFormValues } from "../../analysis-form-model";
import { deriveCalciumMagnesium, deriveCarbon } from "./build-samples-derive";
import { statusOf } from "./build-samples-status";
import { columnIndexOf } from "./mapping-columns";
import { formatPrecise } from "./format-precise";
import { convertToFormUnit, potassiumFormUnit } from "./mapping-convert";
import { parseCsvNumber } from "./csv-number";
import type { CsvTable } from "./csv-table";
import type { ColumnMapping, MappingElement } from "./mapping-types";
import type { Sample } from "./sample-types";

type FieldElement = Exclude<MappingElement, "identification" | "organicMatter">;

const FIELD_ELEMENTS: readonly FieldElement[] = [
  "clayPercent", "sandPercent", "siltPercent", "phosphorus", "carbon", "phCaCl2",
  "aluminum", "potentialAcidity", "calcium", "magnesium", "calciumPlusMagnesium", "potassium",
];

type Read = { text: string; number: number | null };

function cellOf(table: CsvTable, mapping: ColumnMapping, row: string[], element: MappingElement): string | null {
  const choice = mapping.columns[element];
  const index = choice ? columnIndexOf(table.headers, choice.header) : -1;
  return index < 0 ? null : (row[index] ?? "").trim();
}

function readNumber(cell: string | null, element: MappingElement, mapping: ColumnMapping): Read {
  const unit = mapping.columns[element]?.unit ?? "none";
  const parsed = cell ? parseCsvNumber(cell) : null;
  if (parsed === null) return { text: cell ?? "", number: null };
  const converted = convertToFormUnit(element, unit, parsed);
  return { text: formatPrecise(converted), number: converted };
}

function readFields(table: CsvTable, mapping: ColumnMapping, row: string[]) {
  let values: AnalysisFormValues = initialAnalysisValues();
  let nonNumeric = false;
  for (const element of FIELD_ELEMENTS) {
    const cell = cellOf(table, mapping, row, element);
    const read = readNumber(cell, element, mapping);
    nonNumeric ||= read.number === null && read.text !== "";
    values = { ...values, [element satisfies AnalysisFieldName]: read.text };
  }
  const organicMatter = readNumber(cellOf(table, mapping, row, "organicMatter"), "organicMatter", mapping);
  nonNumeric ||= organicMatter.number === null && organicMatter.text !== "";
  return { values, nonNumeric, organicMatter: organicMatter.number };
}

function buildSample(table: CsvTable, mapping: ColumnMapping, row: string[], position: number): Sample {
  const read = readFields(table, mapping, row);
  const potassium = mapping.columns.potassium;
  const base = potassium ? { ...read.values, potassiumUnit: potassiumFormUnit(potassium.unit) } : read.values;
  const carbon = deriveCarbon(base, read.organicMatter);
  const calcium = deriveCalciumMagnesium(carbon.values);
  return {
    id: `sample-${position}`,
    origin: "csv",
    name: cellOf(table, mapping, row, "identification") || fillTemplate(ptBR.csvImport.samples.defaultName, { n: position }),
    values: calcium.values,
    calculated: [...carbon.calculated, ...calcium.calculated],
    status: statusOf(calcium.values, read.nonNumeric),
    location: null,
  };
}

export function buildSamples(table: CsvTable, mapping: ColumnMapping): Sample[] {
  return table.rows.map((row, index) => buildSample(table, mapping, row, index + 1));
}
