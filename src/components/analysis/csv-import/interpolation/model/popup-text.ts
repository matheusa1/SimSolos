import { ptBR } from "@/i18n/pt-BR";
import type { Sample } from "../../model/sample-types";

const { common, interpolation } = ptBR;

/** Unit key of the value as the report states it; potassium follows the unit chosen on the report. */
function reportUnit(sample: Sample, element: string): string {
  const fixed: Record<string, keyof typeof common.units> = {
    phosphorus: "mg/dm3",
    carbon: "g/dm3",
    clayPercent: "percent",
    phCaCl2: "pH",
  };
  if (element === "potassium") return common.units[sample.values.potassiumUnit as keyof typeof common.units];
  return common.units[fixed[element] ?? "cmolc/dm3"];
}

/** Sample name and its value as typed, with the report unit; "no value" when the field is empty. */
export function popupLines(sample: Sample, element: string): { name: string; value: string } {
  const typed = (sample.values[element as keyof Sample["values"]] ?? "").trim();
  if (typed === "") return { name: sample.name, value: interpolation.noValue };
  const unit = reportUnit(sample, element);
  return { name: sample.name, value: unit ? `${typed} ${unit}` : typed };
}
