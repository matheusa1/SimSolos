import type { GypsumCriteria, GypsumProductParameters, GypsumResult } from "@/agronomy/gypsum";
import type { LimeParameters, LimingResult } from "@/agronomy/liming";
import type { NutrientRaiseResult } from "@/agronomy/nutrient-raise";
import type { Unit } from "@/agronomy/types";
import type { TraceGroup } from "@/components/shared/calculation-trace";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate, formatNumber, formatQuantity } from "@/lib/format";
import type { ProductKind } from "@/reference-data";
import type { PhosphorusSourceSimulationParams } from "@/server/simulations/phosphorus";
import type { PotassiumSourceSimulationParams } from "@/server/simulations/potassium";
import type { ProductSimulation, SimulationResult } from "@/server/simulations/types";
import { productLabel, productParamFields } from "./simulation-form-model";

const { common, simulations } = ptBR;
const texts = simulations.results;

export type DoseTableRow = { id: string; product: string; cells: string[] };
export type DoseTableModel = { columns: string[]; rows: DoseTableRow[] };

export type DoseChartItem = { id: string; label: string; value: number; formatted: string };
export type DoseChartModel = { unit: string; ariaLabel: string; items: DoseChartItem[] };

export type GypsumCriteriaModel = { status: string; triggers: string[] };

export type SimulationResultModel = {
  table: DoseTableModel;
  chart: DoseChartModel;
  traceGroups: TraceGroup[];
  gypsumCriteria: GypsumCriteriaModel | null;
};

/** Per-kind columns after the product parameters, plus how a product fills them. */
type KindColumns<P, R> = {
  doseUnit: Unit;
  dose: (result: R) => number | null;
  extraColumns: string[];
  extraCells: (product: ProductSimulation<P, R>) => string[];
};

const SHARED_GROUP_KEY = "shared";

function columnWithUnit(label: string, unit: string): string {
  return fillTemplate(texts.columnWithUnit, { label, unit });
}

function unitLabel(unit: Unit): string {
  return common.units[unit];
}

function paramCells(kind: ProductKind, params: object): string[] {
  const values: Record<string, number> = { ...params };
  return productParamFields(kind).map((field) => formatNumber(values[field.name] ?? 0, "none"));
}

function paramColumns(kind: ProductKind): string[] {
  return productParamFields(kind).map((field) => columnWithUnit(field.label, field.unit));
}

function doseText(dose: number | null, unit: Unit): string {
  if (dose === null) return texts.notNeeded;
  return formatNumber(dose, unit);
}

function valueWhenNeeded(needed: boolean, value: number, unit: Unit): string {
  if (!needed) return texts.emptyValue;
  return formatNumber(value, unit);
}

function traceGroups<P, R>(result: SimulationResult<P, R>): TraceGroup[] {
  const shared: TraceGroup[] =
    result.sharedSteps.length > 0
      ? [{ key: SHARED_GROUP_KEY, label: texts.traceSharedGroup, steps: result.sharedSteps }]
      : [];
  const perProduct = result.products.map((product) => ({
    key: product.productId,
    label: productLabel(product.productId),
    steps: product.steps,
  }));
  return [...shared, ...perProduct];
}

function chartModel<P, R>(result: SimulationResult<P, R>, columns: KindColumns<P, R>): DoseChartModel {
  const unit = unitLabel(columns.doseUnit);
  const items = result.products.map((product) => {
    const dose = columns.dose(product.result);
    return {
      id: product.productId,
      label: productLabel(product.productId),
      value: dose ?? 0,
      formatted: chartValueText(dose, columns.doseUnit),
    };
  });
  const described = items.map((item) => fillTemplate(texts.chartItem, { product: item.label, value: item.formatted }));
  return { unit, items, ariaLabel: fillTemplate(texts.chartAriaLabel, { items: described.join("; ") }) };
}

function chartValueText(dose: number | null, unit: Unit): string {
  if (dose === null) return texts.notNeeded;
  return formatQuantity(dose, unit);
}

function buildModel<P extends object, R>(
  kind: ProductKind,
  result: SimulationResult<P, R>,
  columns: KindColumns<P, R>,
  gypsumCriteria: GypsumCriteriaModel | null = null,
): SimulationResultModel {
  const doseColumn = columnWithUnit(texts.dose, unitLabel(columns.doseUnit));
  const rows = result.products.map((product) => ({
    id: product.productId,
    product: productLabel(product.productId),
    cells: [
      ...paramCells(kind, product.params),
      doseText(columns.dose(product.result), columns.doseUnit),
      ...columns.extraCells(product),
    ],
  }));
  return {
    table: { columns: [texts.product, ...paramColumns(kind), doseColumn, ...columns.extraColumns], rows },
    chart: chartModel(result, columns),
    traceGroups: traceGroups(result),
    gypsumCriteria,
  };
}

function nutrientColumns<P>(oxideLabel: string, soilUnit: Unit): KindColumns<P, NutrientRaiseResult> {
  return {
    doseUnit: "kg/ha",
    dose: (result) => (result.needed ? result.doseKgHa : null),
    extraColumns: [
      columnWithUnit(oxideLabel, unitLabel("kg/ha")),
      columnWithUnit(texts.estimatedAfter, unitLabel(soilUnit)),
    ],
    extraCells: ({ result }) => [
      valueWhenNeeded(result.needed, result.oxideKgHa, "kg/ha"),
      formatNumber(result.estimatedAfter, soilUnit),
    ],
  };
}

export function phosphorusResultModel(
  result: SimulationResult<PhosphorusSourceSimulationParams, NutrientRaiseResult>,
): SimulationResultModel {
  return buildModel("phosphorus", result, nutrientColumns(texts.p2o5, "mg/dm3"));
}

export function potassiumResultModel(
  result: SimulationResult<PotassiumSourceSimulationParams, NutrientRaiseResult>,
): SimulationResultModel {
  return buildModel("potassium", result, nutrientColumns(texts.k2o, "cmolc/dm3"));
}

function supplyText(result: LimingResult): string {
  if (!result.needed) return texts.emptyValue;
  return fillTemplate(texts.supplyValue, {
    calcium: formatNumber(result.calciumSupply, "cmolc/dm3"),
    magnesium: formatNumber(result.magnesiumSupply, "cmolc/dm3"),
    unit: unitLabel("cmolc/dm3"),
  });
}

export function limingResultModel(result: SimulationResult<LimeParameters, LimingResult>): SimulationResultModel {
  return buildModel("lime", result, {
    doseUnit: "t/ha",
    dose: (limingResult) => (limingResult.needed ? limingResult.doseTHa : null),
    extraColumns: [texts.supply],
    extraCells: ({ result: limingResult }) => [supplyText(limingResult)],
  });
}

function criteriaStatus(criteria: GypsumCriteria): string {
  const texts = simulations.gypsumCriteria;
  if (!criteria.evaluated) return texts.notEvaluated;
  if (criteria.indicated) return texts.indicated;
  return texts.notIndicated;
}

/** Criteria depend only on the subsoil data, so every product carries the same ones. */
function gypsumCriteriaModel(result: SimulationResult<GypsumProductParameters, GypsumResult>): GypsumCriteriaModel | null {
  const criteria = result.products[0]?.result.criteria;
  if (!criteria) return null;
  const labels = simulations.gypsumCriteria.triggers;
  return { status: criteriaStatus(criteria), triggers: criteria.triggers.map((trigger) => labels[trigger]) };
}

export function gypsumResultModel(
  result: SimulationResult<GypsumProductParameters, GypsumResult>,
): SimulationResultModel {
  const kgHa = unitLabel("kg/ha");
  return buildModel(
    "gypsum",
    result,
    {
      doseUnit: "kg/ha",
      dose: (gypsumResult) => gypsumResult.doseKgHa,
      extraColumns: [columnWithUnit(texts.calcium, kgHa), columnWithUnit(texts.sulfur, kgHa)],
      extraCells: ({ result: gypsumResult }) => [
        formatNumber(gypsumResult.calciumKgHa, "kg/ha"),
        formatNumber(gypsumResult.sulfurKgHa, "kg/ha"),
      ],
    },
    gypsumCriteriaModel(result),
  );
}
