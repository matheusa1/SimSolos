import type { IndicatorInput } from "../indicators";
import { formulaStep, traced } from "../trace";
import type { FormulaStep, Operand, Traced } from "../types";
import { charge, REACTIVE_FRACTION_ASSUMPTION, SOURCE_IDS } from "./operands";
import type { LimingSupply } from "./types";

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
