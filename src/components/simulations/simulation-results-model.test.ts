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

describe("gypsum calcium saturation", () => {
  const cec = (subsoilCalcium: number) =>
    resultOf(
      simulateGypsum({
        method: "calciumCec",
        subsoilCalcium,
        subsoilMagnesium: 0.2,
        subsoilPotassium: 0.09,
        subsoilAluminum: 1.4,
        products: gypsumProducts,
      }),
    );

  it("CA04: should show the calcium saturation and its indication", () => {
    expect(gypsumResultModel(cec(0.2)).gypsumCriteria?.calciumSaturation).toBe(
      "Saturação por Ca na CTCe (20–40 cm): 10,6%, abaixo de 54%.",
    );
    expect(gypsumResultModel(cec(3)).gypsumCriteria?.calciumSaturation).toBe(
      "Saturação por Ca na CTCe (20–40 cm): 64,0%, igual ou acima de 54%.",
    );
  });
});

describe("cost by dose", () => {
  const priced = (price: number | null, product = calciticLime) => ({ ...product, pricePerTon: price });

  it("CA03: adds the cost column with dose x price, and a dash for unpriced products", () => {
    const { table } = limingResultModel(liming(34.6, [priced(200), priced(null, dolomiticLime)]));

    expect(table.columns.at(-1)).toBe("Custo (R$/ha)");
    expect(table.rows[0]!.cells.at(-1)).toBe("745,76");
    expect(table.rows[1]!.cells.at(-1)).toBe("—");
  });

  it("CA03: divides kg/ha doses by 1000 for phosphorus, potassium and gypsum", () => {
    const p = phosphorusResultModel(
      resultOf(simulatePhosphorus({ current: 5, target: 22, depthCm: 20, products: [{ ...tripleSuperphosphate, pricePerTon: 3000 }] })),
    );
    const k = potassiumResultModel(
      resultOf(simulatePotassium({ current: 50, potassiumUnit: "mg/dm3", target: 0.3, depthCm: 20, products: [{ ...potassiumChloride, pricePerTon: 2000 }] })),
    );
    const g = gypsumResultModel(
      resultOf(simulateGypsum({ method: "clay50", clayPercent: 40, products: [{ ...gypsumProducts[0]!, pricePerTon: 100 }] })),
    );

    expect(p.table.rows[0]!.cells.at(-1)).toBe("1.693,64");
    expect(k.table.rows[0]!.cells.at(-1)).toBe("772,02");
    expect(g.table.rows[0]!.cells.at(-1)).toBe("200,00");
  });

  it("CA08: leaves the table unchanged and hides the chart when no price is given", () => {
    const model = limingResultModel(liming(34.6));

    expect(model.table.columns).not.toContain("Custo (R$/ha)");
    expect(model.costBenefit).toMatchObject({ status: "hidden", warning: null });
  });

  it("CA10: costs zero when the dose is null and a price is given", () => {
    const l = limingResultModel(liming(75, [priced(200)]));
    const p = phosphorusResultModel(
      resultOf(simulatePhosphorus({ current: 30, target: 22, depthCm: 20, products: [{ ...tripleSuperphosphate, pricePerTon: 3000 }] })),
    );

    expect(l.table.rows[0]!.cells.at(-1)).toBe("0,00");
    expect(p.table.rows[0]!.cells.at(-1)).toBe("0,00");
    expect(p.costBenefit.status).toBe("needMorePrices");
  });

  it("CA05: warns that two priced products are needed, naming the unpriced ones", () => {
    const { costBenefit } = limingResultModel(liming(34.6, [priced(200), priced(null, dolomiticLime)]));

    expect(costBenefit.status).toBe("needMorePrices");
    expect(costBenefit.points).toEqual([]);
    expect(costBenefit.warning).toContain("pelo menos dois produtos com preço");
    expect(costBenefit.warning).toContain("Calcário dolomítico");
  });

  it("CA04/CA07: builds one point per priced product with a textual description", () => {
    const { costBenefit } = limingResultModel(liming(34.6, [priced(200), priced(300, dolomiticLime)]));

    expect(costBenefit.status).toBe("chart");
    expect(costBenefit.warning).toBeNull();
    expect(costBenefit.doseLabel).toBe("Dose (t/ha)");
    expect(costBenefit.points[0]).toMatchObject({
      id: "calciticLime",
      label: "Calcário calcítico",
      costFormatted: "745,76",
      doseFormatted: "3,73",
    });
    expect(costBenefit.points[0]!.dose).toBeCloseTo(3.7288, 3);
    expect(costBenefit.points[0]!.cost).toBeCloseTo(745.76, 2);
    expect(costBenefit.ariaLabel).toContain("Calcário calcítico: dose 3,73 t/ha, custo R$ 745,76/ha");
  });

  it("CA06: lists unpriced products left out of the chart", () => {
    const magnesianLime = { productId: "magnesianLime", prnt: 78, caoPercent: 32, mgoPercent: 12, pricePerTon: null };
    const { costBenefit } = limingResultModel(
      liming(34.6, [priced(200), priced(300, dolomiticLime), magnesianLime]),
    );

    expect(costBenefit.status).toBe("chart");
    expect(costBenefit.points).toHaveLength(2);
    expect(costBenefit.excluded).toEqual(["Calcário magnesiano"]);
    expect(costBenefit.warning).toContain("Calcário magnesiano");
  });

  it("uses the kg/ha dose on the X axis for gypsum", () => {
    const { costBenefit } = gypsumResultModel(
      resultOf(simulateGypsum({ method: "clay50", clayPercent: 40, products: gypsumProducts.map((product) => ({ ...product, pricePerTon: 100 })) })),
    );

    expect(costBenefit.doseLabel).toBe("Dose (kg/ha)");
    expect(costBenefit.points[0]).toMatchObject({ dose: 2000, cost: 200 });
  });

  it("uses the kg/ha dose for phosphorus and potassium, zero when not needed", () => {
    const p = phosphorusResultModel(
      resultOf(simulatePhosphorus({ current: 5, target: 22, depthCm: 20, products: [{ ...tripleSuperphosphate, pricePerTon: 1 }, { ...tripleSuperphosphate, productId: "monoammoniumPhosphate", pricePerTon: 2 }] })),
    ).costBenefit;
    const k = potassiumResultModel(
      resultOf(simulatePotassium({ current: 0.5, potassiumUnit: "cmolc/dm3", target: 0.3, depthCm: 20, products: [{ ...potassiumChloride, pricePerTon: 1 }, { ...potassiumChloride, productId: "potassiumSulfate", pricePerTon: 2 }] })),
    ).costBenefit;

    expect(p.doseLabel).toBe("Dose (kg/ha)");
    expect(p.points[0]!.dose).toBeGreaterThan(0);
    expect(k.doseLabel).toBe("Dose (kg/ha)");
    expect(k.points[0]).toMatchObject({ dose: 0, cost: 0, doseFormatted: "0" });
  });
});
