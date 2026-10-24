import type { Unit } from "@/agronomy/types";
import type { TraceGroup } from "@/components/shared/calculation-trace";
import type { ProductSimulation } from "@/server/simulations/types";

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
export type KindColumns<P, R> = {
  doseUnit: Unit;
  dose: (result: R) => number | null;
  extraColumns: string[];
  extraCells: (product: ProductSimulation<P, R>) => string[];
};
