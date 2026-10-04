import { CAO_KG_PER_CMOLC_PER_CM, MGO_KG_PER_CMOLC_PER_CM } from "./constants";
import { layerFactor } from "./conversions";
import type { IndicatorInput } from "./indicators";
import { formulaStep, noteStep, traced } from "./trace";
import type { FormulaStep, Operand, Traced } from "./types";

export type LimeParameters = { prnt: number; caoPercent: number; mgoPercent: number };

export type LimingInput = {
  baseSaturation: number;
  targetBaseSaturation: number;
  potentialCec: number;
  depthCm: number;
  product: LimeParameters;
};

/** Supplies in cmolc/dm³. */
export type LimingResult = {
  needed: boolean;
  doseTHa: number;
  calciumSupply: number;
  magnesiumSupply: number;
};

const SOURCE_IDS = ["pauletti-motta-2019"];
const REACTIVE_FRACTION_ASSUMPTION = "limingReactiveFraction";

const NO_LIMING: LimingResult = {
  needed: false,
  doseTHa: 0,
  calciumSupply: 0,
  magnesiumSupply: 0,
};

const percent = (symbol: string, value: number): Operand => ({ symbol, value, unit: "percent" });
const constant = (symbol: string, value: number): Operand => ({ symbol, value, unit: "none" });
const dose = (value: number): Operand => ({ symbol: "NC", value, unit: "t/ha" });
const charge = (symbol: string, value: number): Operand => ({ symbol, value, unit: "cmolc/dm3" });

type SupplyParams = {
  key: string;
  doseTHa: number;
  oxide: Operand;
  prnt: number;
  conversion: Operand;
  depthCm: number;
  resultSymbol: string;
};

/**
 * Cation supplied by the reactive fraction of the lime:
 * dose (kg/ha) × oxide fraction × PRNT fraction / (kg of oxide per cmolc per cm × depth).
 */
function cationSupply({
  key,
  doseTHa,
  oxide,
  prnt,
  conversion,
  depthCm,
  resultSymbol,
}: SupplyParams): Traced<number> {
  const supply =
    (((((doseTHa * 1000 * oxide.value) / 100) * prnt) / 100) / (conversion.value * depthCm));
  return traced(supply, [
    formulaStep({
      key,
      expression: `{NC} × 1000 × {${oxide.symbol}} / 100 × {PRNT} / 100 / ({${conversion.symbol}} × {p})`,
      inputs: [
        dose(doseTHa),
        oxide,
        percent("PRNT", prnt),
        conversion,
        { symbol: "p", value: depthCm, unit: "cm" },
      ],
      result: charge(resultSymbol, supply),
      sourceIds: SOURCE_IDS,
      assumptionKey: REACTIVE_FRACTION_ASSUMPTION,
    }),
  ]);
}

export function computeLiming(input: LimingInput): Traced<LimingResult> {
  const { baseSaturation, targetBaseSaturation, potentialCec, depthCm, product } = input;
  const factor = layerFactor(depthCm);

  if (baseSaturation >= targetBaseSaturation) {
    return traced({ ...NO_LIMING }, [
      ...factor.steps,
      noteStep("liming.noNeed", { V1: baseSaturation, V2: targetBaseSaturation }),
    ]);
  }

  const doseTHa =
    (((targetBaseSaturation - baseSaturation) * potentialCec) / product.prnt) * factor.value;
  const requirement = formulaStep({
    key: "liming.requirement",
    expression: "({V₂} − {V₁}) × {T} / {PRNT} × {f_p}",
    inputs: [
      percent("V₂", targetBaseSaturation),
      percent("V₁", baseSaturation),
      charge("T", potentialCec),
      percent("PRNT", product.prnt),
      constant("f_p", factor.value),
    ],
    result: dose(doseTHa),
    sourceIds: SOURCE_IDS,
  });

  const calcium = cationSupply({
    key: "liming.calciumSupply",
    doseTHa,
    oxide: percent("CaO", product.caoPercent),
    prnt: product.prnt,
    conversion: constant("c_Ca", CAO_KG_PER_CMOLC_PER_CM),
    depthCm,
    resultSymbol: "ΔCa²⁺",
  });
  const magnesium = cationSupply({
    key: "liming.magnesiumSupply",
    doseTHa,
    oxide: percent("MgO", product.mgoPercent),
    prnt: product.prnt,
    conversion: constant("c_Mg", MGO_KG_PER_CMOLC_PER_CM),
    depthCm,
    resultSymbol: "ΔMg²⁺",
  });

  return traced(
    {
      needed: true,
      doseTHa,
      calciumSupply: calcium.value,
      magnesiumSupply: magnesium.value,
    },
    [...factor.steps, requirement, ...calcium.steps, ...magnesium.steps],
  );
}

export type LimingSupply = { calciumSupply: number; magnesiumSupply: number };

function scenarioStep(
  key: string,
  expression: string,
  inputs: Operand[],
  result: Operand,
): FormulaStep {
  return formulaStep({
    key: `limingScenario.${key}`,
    expression,
    inputs,
    result,
    sourceIds: SOURCE_IDS,
    assumptionKey: REACTIVE_FRACTION_ASSUMPTION,
  });
}

/**
 * Estimates the exchangeable composition after liming. The neutralized charge
 * (ΔCa²⁺ + ΔMg²⁺) is removed from Al³⁺ and H + Al, floored at zero; K⁺ is kept.
 */
export function estimateLimingScenario(
  soil: IndicatorInput,
  supply: LimingSupply,
): Traced<IndicatorInput> {
  const { calciumSupply, magnesiumSupply } = supply;
  const neutralized = calciumSupply + magnesiumSupply;
  const calcium = soil.calcium + calciumSupply;
  const magnesium = soil.magnesium + magnesiumSupply;
  const aluminum = Math.max(0, soil.aluminum - neutralized);
  const potentialAcidity = Math.max(0, soil.potentialAcidity - neutralized);

  const calciumSupplyOperand = charge("ΔCa²⁺", calciumSupply);
  const magnesiumSupplyOperand = charge("ΔMg²⁺", magnesiumSupply);
  const neutralizedOperand = charge("N", neutralized);

  return traced({ ...soil, calcium, magnesium, aluminum, potentialAcidity }, [
    scenarioStep(
      "neutralized",
      "{ΔCa²⁺} + {ΔMg²⁺}",
      [calciumSupplyOperand, magnesiumSupplyOperand],
      neutralizedOperand,
    ),
    scenarioStep(
      "calcium",
      "{Ca²⁺} + {ΔCa²⁺}",
      [charge("Ca²⁺", soil.calcium), calciumSupplyOperand],
      charge("Ca²⁺'", calcium),
    ),
    scenarioStep(
      "magnesium",
      "{Mg²⁺} + {ΔMg²⁺}",
      [charge("Mg²⁺", soil.magnesium), magnesiumSupplyOperand],
      charge("Mg²⁺'", magnesium),
    ),
    scenarioStep(
      "aluminum",
      "max(0, {Al³⁺} − {N})",
      [charge("Al³⁺", soil.aluminum), neutralizedOperand],
      charge("Al³⁺'", aluminum),
    ),
    scenarioStep(
      "potentialAcidity",
      "max(0, ({H + Al}) − {N})",
      [charge("H + Al", soil.potentialAcidity), neutralizedOperand],
      charge("H + Al'", potentialAcidity),
    ),
  ]);
}
