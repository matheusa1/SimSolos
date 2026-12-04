import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import { elementDisplayName } from "./legend-items";
import type { InterpolationState } from "./interpolation-state";

const texts = ptBR.interpolation.warnings;

/** Text of the warning shown under the map for the element, or null when the surface is fine. */
export function warningMessage(state: InterpolationState, element: string): string | null {
  const { issue, constant } = state.result;
  const template = pickTemplate(issue, constant, state.scale === null);
  if (!template) return null;
  return fillTemplate(template, { element: elementDisplayName(element) });
}

function pickTemplate(issue: string | null, constant: boolean, noScale: boolean): string | null {
  if (noScale) return texts.noScale;
  if (issue === "tooFewSamples") return texts.tooFewSamples;
  if (issue === "noCells") return texts.noCells;
  if (constant) return texts.constant;
  return null;
}
