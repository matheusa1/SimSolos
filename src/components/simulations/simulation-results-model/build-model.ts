import type { Unit } from "@/agronomy/types";
import type { TraceGroup } from "@/components/shared/calculation-trace";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate, formatCost, formatNumber, formatQuantity } from "@/lib/format";
import type { ProductKind } from "@/reference-data";
import type { SimulationResult } from "@/server/simulations/types";
import { productLabel, productParamFields } from "../simulation-form-model";
import { costBenefitModel, costPerHa } from "./cost-benefit";
import type { DoseChartModel, DoseTableModel, DoseTableRow, GypsumCriteriaModel, KindColumns, SimulationResultModel } from "./types";

const { common, simulations } = ptBR;
const texts = simulations.results;

export { simulations, texts };

const SHARED_GROUP_KEY = "shared";

export function columnWithUnit(label: string, unit: string): string {
  return fillTemplate(texts.columnWithUnit, { label, unit });
}

export function unitLabel(unit: Unit): string {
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

export function valueWhenNeeded(needed: boolean, value: number, unit: Unit): string {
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

function costCell(cost: number | null): string {
  return cost === null ? texts.emptyValue : formatCost(cost);
}

function buildRows<P extends object, R>(
  kind: ProductKind,
  result: SimulationResult<P, R>,
  columns: KindColumns<P, R>,
  withCost: boolean,
): DoseTableRow[] {
  return result.products.map((product) => ({
    id: product.productId,
    product: productLabel(product.productId),
    cells: [
      ...paramCells(kind, product.params),
      doseText(columns.dose(product.result), columns.doseUnit),
      ...columns.extraCells(product),
      ...(withCost ? [costCell(costPerHa(product, columns))] : []),
    ],
  }));
}

function tableColumns<P, R>(kind: ProductKind, columns: KindColumns<P, R>, withCost: boolean): string[] {
  const doseColumn = columnWithUnit(texts.dose, unitLabel(columns.doseUnit));
  const costColumns = withCost ? [simulations.costBenefit.costColumn] : [];
  return [texts.product, ...paramColumns(kind), doseColumn, ...columns.extraColumns, ...costColumns];
}

function tableModel<P extends object, R>(
  kind: ProductKind,
  result: SimulationResult<P, R>,
  columns: KindColumns<P, R>,
): DoseTableModel {
  const withCost = result.products.some((product) => product.pricePerTon !== null);
  return { columns: tableColumns(kind, columns, withCost), rows: buildRows(kind, result, columns, withCost) };
}

export function buildModel<P extends object, R>(
  kind: ProductKind,
  result: SimulationResult<P, R>,
  columns: KindColumns<P, R>,
  gypsumCriteria: GypsumCriteriaModel | null = null,
): SimulationResultModel {
  return {
    table: tableModel(kind, result, columns),
    chart: chartModel(result, columns),
    traceGroups: traceGroups(result),
    gypsumCriteria,
    costBenefit: costBenefitModel(result, columns),
  };
}
