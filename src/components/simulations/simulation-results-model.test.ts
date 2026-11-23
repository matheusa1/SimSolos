import { describe, expect, it } from "vitest";
import { simulateGypsum } from "@/server/simulations/gypsum";
import { simulateLiming } from "@/server/simulations/liming";
import { simulatePhosphorus } from "@/server/simulations/phosphorus";
import { simulatePotassium } from "@/server/simulations/potassium";
import type { SimulationResponse } from "@/server/simulations/types";
import {
  gypsumResultModel,
  limingResultModel,
  phosphorusResultModel,
  potassiumResultModel,
} from "./simulation-results-model";

function resultOf<P, R>(response: SimulationResponse<P, R>) {
  if (!response.ok) throw new Error(`expected ok: ${JSON.stringify(response.fieldErrors)}`);
  return response.result;
}

const calciticLime = { productId: "calciticLime", prnt: 90, caoPercent: 42, mgoPercent: 4 };
const dolomiticLime = { productId: "dolomiticLime", prnt: 85, caoPercent: 30, mgoPercent: 18 };

function liming(baseSaturation: number, products = [calciticLime, dolomiticLime]) {
  return resultOf(
    simulateLiming({ baseSaturation, targetBaseSaturation: 70, potentialCec: 9.48, depthCm: 20, products }),
  );
}

const tripleSuperphosphate = { productId: "tripleSuperphosphate", p2o5Percent: 46, efficiencyPercent: 30 };

function phosphorus(current: number) {
  return resultOf(simulatePhosphorus({ current, target: 22, depthCm: 20, products: [tripleSuperphosphate] }));
}

const potassiumChloride = { productId: "potassiumChloride", k2oPercent: 60, efficiencyPercent: 70 };

function potassium(current: number, potassiumUnit: "mg/dm3" | "cmolc/dm3") {
  return resultOf(
    simulatePotassium({ current, potassiumUnit, target: 0.3, depthCm: 20, products: [potassiumChloride] }),
  );
}

const gypsumProducts = [
  { productId: "agriculturalGypsum", calciumPercent: 17, sulfurPercent: 14 },
  { productId: "highPurityGypsum", calciumPercent: 20, sulfurPercent: 16 },
];

function gypsum(subsoil: Record<string, number> = {}) {
  return resultOf(simulateGypsum({ method: "clay50", clayPercent: 40, ...subsoil, products: gypsumProducts }));
}

describe("limingResultModel", () => {
  it("should build one row per product with params, dose in t/ha and supply", () => {
    const { table } = limingResultModel(liming(34.6));

    expect(table.columns).toEqual(["Produto", "PRNT (%)", "CaO (%)", "MgO (%)", "Dose (t/ha)", "Aporte estimado"]);
    expect(table.rows).toEqual([
      {
        id: "calciticLime",
        product: "Calcário calcítico",
        cells: ["90", "42", "4", "3,73", "Ca²⁺ +2,51 · Mg²⁺ +0,33 cmolc/dm³"],
      },
      {
        id: "dolomiticLime",
        product: "Calcário dolomítico",
        cells: ["85", "30", "18", "3,95", "Ca²⁺ +1,80 · Mg²⁺ +1,50 cmolc/dm³"],
      },
    ]);
  });

  it("should show the edited params with comma decimals", () => {
    const { table } = limingResultModel(liming(34.6, [{ ...calciticLime, prnt: 85.5 }]));

    expect(table.rows[0]!.cells.slice(0, 3)).toEqual(["85,5", "42", "4"]);
  });

  it("should show no need and an empty supply when liming is not needed", () => {
    const { table, chart } = limingResultModel(liming(75));

    expect(table.rows[0]!.cells.slice(3)).toEqual(["Sem necessidade", "—"]);
    expect(chart.items[0]).toMatchObject({ value: 0, formatted: "Sem necessidade" });
  });

  it("should list chart items in input order with formatted doses", () => {
    const { chart } = limingResultModel(liming(34.6));

    expect(chart.unit).toBe("t/ha");
    expect(chart.items.map(({ id, label, formatted }) => ({ id, label, formatted }))).toEqual([
      { id: "calciticLime", label: "Calcário calcítico", formatted: "3,73 t/ha" },
      { id: "dolomiticLime", label: "Calcário dolomítico", formatted: "3,95 t/ha" },
    ]);
    expect(chart.items[0]!.value).toBeCloseTo(3.7288, 4);
    expect(chart.ariaLabel).toBe(
      "Gráfico de barras da dose necessária por produto: Calcário calcítico: 3,73 t/ha; Calcário dolomítico: 3,95 t/ha.",
    );
  });

  it("should have no shared trace group when there are no shared steps", () => {
    const result = liming(34.6);
    const { traceGroups } = limingResultModel(result);

    expect(traceGroups).toEqual([
      { key: "calciticLime", label: "Calcário calcítico", steps: result.products[0]!.steps },
      { key: "dolomiticLime", label: "Calcário dolomítico", steps: result.products[1]!.steps },
    ]);
  });

  it("should not carry gypsum criteria", () => {
    expect(limingResultModel(liming(34.6)).gypsumCriteria).toBeNull();
  });
});

describe("phosphorusResultModel", () => {
  it("should show the dose and P2O5 in kg/ha and the estimated P after the dose", () => {
    const { table, chart } = phosphorusResultModel(phosphorus(5));

    expect(table.columns).toEqual([
      "Produto",
      "P₂O₅ (%)",
      "Eficiência (%)",
      "Dose (kg/ha)",
      "P₂O₅ (kg/ha)",
      "Teor estimado após a dose (mg/dm³)",
    ]);
    expect(table.rows).toEqual([
      { id: "tripleSuperphosphate", product: "Superfosfato triplo", cells: ["46", "30", "565", "78", "22,0"] },
    ]);
    expect(chart.unit).toBe("kg/ha");
    expect(chart.items[0]!.formatted).toBe("565 kg/ha");
  });

  it("should show no need, an empty oxide and the current level when P is already at the target", () => {
    const { table, chart } = phosphorusResultModel(phosphorus(30));

    expect(table.rows[0]!.cells.slice(2)).toEqual(["Sem necessidade", "—", "30,0"]);
    expect(chart.items[0]).toMatchObject({ value: 0, formatted: "Sem necessidade" });
  });
});

describe("potassiumResultModel", () => {
  it("should show K2O columns with the estimated K in cmolc/dm3", () => {
    const { table } = potassiumResultModel(potassium(50, "mg/dm3"));

    expect(table.columns.slice(1)).toEqual([
      "K₂O (%)",
      "Eficiência (%)",
      "Dose (kg/ha)",
      "K₂O (kg/ha)",
      "Teor estimado após a dose (cmolc/dm³)",
    ]);
    expect(table.rows[0]!.cells).toEqual(["60", "70", "386", "162", "0,30"]);
  });

  it("should show no need when K is already at the target", () => {
    const { table } = potassiumResultModel(potassium(0.5, "cmolc/dm3"));

    expect(table.rows[0]!.cells.slice(2)).toEqual(["Sem necessidade", "—", "0,50"]);
  });

  it("should put the shared input steps first, then one group per product", () => {
    const result = potassium(50, "mg/dm3");
    const { traceGroups } = potassiumResultModel(result);

    expect(result.sharedSteps.length).toBeGreaterThan(0);
    expect(traceGroups).toEqual([
      { key: "shared", label: "Dados de entrada", steps: result.sharedSteps },
      { key: "potassiumChloride", label: "Cloreto de potássio", steps: result.products[0]!.steps },
    ]);
  });
});

describe("gypsumResultModel", () => {
  it("should show the dose and the Ca and S supplied in kg/ha", () => {
    const { table, chart } = gypsumResultModel(gypsum());

    expect(table.columns).toEqual(["Produto", "Ca (%)", "S (%)", "Dose (kg/ha)", "Ca (kg/ha)", "S (kg/ha)"]);
    expect(table.rows).toEqual([
      { id: "agriculturalGypsum", product: "Gesso agrícola", cells: ["17", "14", "2.000", "340", "280"] },
      { id: "highPurityGypsum", product: "Gesso agrícola (alta pureza)", cells: ["20", "16", "1.700", "340", "272"] },
    ]);
    expect(chart.items.map((item) => item.value)).toEqual([2000, 1700]);
  });

  it("should report criteria as not evaluated without subsoil data", () => {
    expect(gypsumResultModel(gypsum()).gypsumCriteria).toEqual({
      status:
        "Critérios não avaliados: dados da camada 20–40 cm não informados. A dose é calculada mesmo assim.",
      triggers: [],
    });
  });

  it("should report indication with the met triggers", () => {
    expect(gypsumResultModel(gypsum({ subsoilCalcium: 0.3, subsoilAluminum: 0.8 })).gypsumCriteria).toEqual({
      status: "Os dados de subsuperfície sugerem o uso de gesso.",
      triggers: ["Ca²⁺ abaixo do limite", "Al³⁺ acima do limite"],
    });
  });

  it("should report no indication when no subsoil criterion is met", () => {
    expect(gypsumResultModel(gypsum({ subsoilCalcium: 1, subsoilAluminumSaturation: 5 })).gypsumCriteria).toEqual({
      status: "Os dados de subsuperfície não sugerem o uso de gesso.",
      triggers: [],
    });
  });

  it("should report the aluminum saturation trigger", () => {
    expect(gypsumResultModel(gypsum({ subsoilAluminumSaturation: 35 })).gypsumCriteria?.triggers).toEqual([
      "Saturação por alumínio (m%) acima do limite",
    ]);
  });
});
