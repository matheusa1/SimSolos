import type {
  CalculationStep,
  FormulaStep,
  NoteStep,
  Operand,
  Traced,
  Unit,
} from "./types";

const PLACEHOLDER = /\{([^{}]+)\}/g;

export type FormulaStepParams = {
  key: string;
  expression: string;
  inputs: Operand[];
  result: Operand;
  sourceIds?: string[];
  assumptionKey?: string;
};

export type ValueFormatter = (value: number, unit: Unit) => string;

function placeholderSymbols(expression: string): Set<string> {
  return new Set(Array.from(expression.matchAll(PLACEHOLDER), (match) => match[1] ?? ""));
}

function assertInputsMatchPlaceholders(key: string, expression: string, inputs: Operand[]): void {
  const placeholders = placeholderSymbols(expression);
  const inputSymbols = new Set(inputs.map((input) => input.symbol));

  for (const symbol of placeholders) {
    if (!inputSymbols.has(symbol)) {
      throw new Error(`Formula step "${key}": missing input for placeholder "${symbol}"`);
    }
  }
  for (const symbol of inputSymbols) {
    if (!placeholders.has(symbol)) {
      throw new Error(`Formula step "${key}": unused input "${symbol}" not referenced in expression`);
    }
  }
}

export function formulaStep(params: FormulaStepParams): FormulaStep {
  assertInputsMatchPlaceholders(params.key, params.expression, params.inputs);
  return { kind: "formula", ...params };
}

export function renderFormula(step: FormulaStep): string {
  const expression = step.expression.replace(PLACEHOLDER, (_match, symbol: string) => symbol);
  return `${step.result.symbol} = ${expression}`;
}

export function renderSubstitution(step: FormulaStep, format: ValueFormatter): string {
  const bySymbol = new Map(step.inputs.map((input) => [input.symbol, input]));
  return step.expression.replace(PLACEHOLDER, (match, symbol: string) => {
    const input = bySymbol.get(symbol);
    return input ? format(input.value, input.unit) : match;
  });
}

export function noteStep(key: string, params?: Record<string, number | string>): NoteStep {
  return params === undefined ? { kind: "note", key } : { kind: "note", key, params };
}

export function traced<T>(value: T, steps: CalculationStep[]): Traced<T> {
  return { value, steps };
}

export function mergeSteps(
  ...items: Array<Traced<unknown> | CalculationStep[]>
): CalculationStep[] {
  return items.flatMap((item) => (Array.isArray(item) ? item : item.steps));
}
