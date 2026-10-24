import { CAO_KG_PER_CMOLC_PER_CM, MGO_KG_PER_CMOLC_PER_CM } from "../constants";
import { layerFactor } from "../conversions";
import { formulaStep, noteStep, traced } from "../trace";
import type { Operand, Traced } from "../types";
import {
  charge,
  constant,
  dose,
  percent,
  REACTIVE_FRACTION_ASSUMPTION,
  SOURCE_IDS,
} from "./operands";
import type { LimingInput, LimingResult } from "./types";

const NO_LIMING: LimingResult = {
  needed: false,
  doseTHa: 0,
  calciumSupply: 0,
  magnesiumSupply: 0,
};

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
