import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate, formatCost, formatNumber } from "@/lib/format";
import type { ProductSimulation, SimulationResult } from "@/server/simulations/types";
import { productLabel } from "../simulation-form-model";
import type { CostBenefitModel, CostBenefitPoint, KindColumns } from "./types";

const texts = ptBR.simulations.costBenefit;
const MIN_PRICED_PRODUCTS = 2;
const KG_PER_TON = 1000;

/** One product of the comparison; `cost` is null when no price was given. */
export type CostBenefitEntry = {
  id: string;
  label: string;
  cost: number | null;
  benefit: number;
  benefitFormatted: string;
};

export type CostBenefitAxis = { label: string; unit: string };

function toPoint(entry: CostBenefitEntry & { cost: number }): CostBenefitPoint {
  return { ...entry, costFormatted: formatCost(entry.cost) };
}

function describePoints(points: CostBenefitPoint[], unit: string): string {
  if (points.length === 0) return "";
  const described = points.map((point) =>
    fillTemplate(texts.point, {
      product: point.label,
      cost: point.costFormatted,
      benefit: point.benefitFormatted,
      unit,
    }),
  );
  return fillTemplate(texts.ariaLabel, { items: described.join("; ") });
}

function warningFor(status: CostBenefitModel["status"], excluded: string[]): string | null {
  if (status === "hidden") return null;
  const products = excluded.join(", ");
  if (status === "chart") return excluded.length > 0 ? fillTemplate(texts.excluded, { products }) : null;
  if (excluded.length === 0) return texts.needMorePrices;
  return `${texts.needMorePrices} ${fillTemplate(texts.needMorePricesExcluded, { products })}`;
}

export function buildCostBenefit(entries: CostBenefitEntry[], axis: CostBenefitAxis): CostBenefitModel {
  const priced = entries.filter((entry): entry is CostBenefitEntry & { cost: number } => entry.cost !== null);
  const excluded = entries.filter((entry) => entry.cost === null).map((entry) => entry.label);
  const status =
    priced.length === 0 ? "hidden" : priced.length < MIN_PRICED_PRODUCTS ? "needMorePrices" : "chart";
  const points = status === "chart" ? priced.map(toPoint) : [];
  return {
    status,
    points,
    excluded,
    benefitLabel: axis.label,
    benefitUnit: axis.unit,
    ariaLabel: describePoints(points, axis.unit),
    warning: warningFor(status, excluded),
  };
}

/** Cost in R$/ha: dose in t/ha times the R$/t price; null without a price, zero without a dose. */
export function costPerHa<P, R>(product: ProductSimulation<P, R>, columns: KindColumns<P, R>): number | null {
  if (product.pricePerTon === null) return null;
  const dose = columns.dose(product.result) ?? 0;
  const tonsPerHa = columns.doseUnit === "kg/ha" ? dose / KG_PER_TON : dose;
  return tonsPerHa * product.pricePerTon;
}

export function costBenefitModel<P, R>(result: SimulationResult<P, R>, columns: KindColumns<P, R>): CostBenefitModel {
  const { benefit } = columns;
  const entries = result.products.map((product) => {
    const value = benefit.value(product.result);
    return {
      id: product.productId,
      label: productLabel(product.productId),
      cost: costPerHa(product, columns),
      benefit: value,
      benefitFormatted: formatNumber(value, benefit.unit),
    };
  });
  return buildCostBenefit(entries, { label: benefit.label, unit: ptBR.common.units[benefit.unit] });
}
