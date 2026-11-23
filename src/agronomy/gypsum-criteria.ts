import type { GypsumParameters } from "@/reference-data";
import type { GypsumCriteria, GypsumTrigger, SubsoilData } from "./gypsum-types";
import { noteStep } from "./trace";
import type { NoteStep } from "./types";

type Criterion = {
  trigger: GypsumTrigger;
  value: number | undefined;
  threshold: number;
  isMet: (value: number, threshold: number) => boolean;
};

const below = (value: number, threshold: number): boolean => value < threshold;
const above = (value: number, threshold: number): boolean => value > threshold;

function subsoilCriteria(subsoil: SubsoilData, params: GypsumParameters): Criterion[] {
  const thresholds = params.subsoilCriteria;
  return [
    { trigger: "lowCalcium", value: subsoil.calcium, threshold: thresholds.calciumBelowCmolcDm3, isMet: below },
    { trigger: "highAluminum", value: subsoil.aluminum, threshold: thresholds.aluminumAboveCmolcDm3, isMet: above },
    {
      trigger: "highAluminumSaturation",
      value: subsoil.aluminumSaturation,
      threshold: thresholds.aluminumSaturationAbovePercent,
      isMet: above,
    },
  ];
}

export function evaluateCriteria(
  subsoil: SubsoilData | undefined,
  params: GypsumParameters,
): { criteria: GypsumCriteria; steps: NoteStep[] } {
  const provided = subsoil
    ? subsoilCriteria(subsoil, params).filter(
        (criterion): criterion is Criterion & { value: number } => criterion.value !== undefined,
      )
    : [];

  if (provided.length === 0) {
    return {
      criteria: { evaluated: false, indicated: null, triggers: [] },
      steps: [noteStep("gypsum.criteriaNotEvaluated")],
    };
  }

  const steps: NoteStep[] = [];
  const triggers: GypsumTrigger[] = [];
  for (const { trigger, value, threshold, isMet } of provided) {
    const met = isMet(value, threshold);
    if (met) triggers.push(trigger);
    steps.push(noteStep("gypsum.criterion", { criterion: trigger, value, threshold, met: String(met) }));
  }

  const indicated = triggers.length > 0;
  steps.push(noteStep(indicated ? "gypsum.indicated" : "gypsum.notIndicated"));
  return { criteria: { evaluated: true, indicated, triggers }, steps };
}
