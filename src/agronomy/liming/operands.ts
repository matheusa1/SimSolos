import type { Operand } from "../types";

export const SOURCE_IDS = ["pauletti-motta-2019"];
export const REACTIVE_FRACTION_ASSUMPTION = "limingReactiveFraction";

export const percent = (symbol: string, value: number): Operand => ({ symbol, value, unit: "percent" });
export const constant = (symbol: string, value: number): Operand => ({ symbol, value, unit: "none" });
export const dose = (value: number): Operand => ({ symbol: "NC", value, unit: "t/ha" });
export const charge = (symbol: string, value: number): Operand => ({ symbol, value, unit: "cmolc/dm3" });
