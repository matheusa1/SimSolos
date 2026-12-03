import type { Unit } from "@/agronomy/types";
import { ptBR } from "@/i18n/pt-BR";
import { formatInterval, fillTemplate } from "@/lib/format";
import type { ColorScale } from "@/interpolation/color-scale";

const { common, interpolation } = ptBR;

export type LegendItem = { color: string; label: string; range: string };
export type Legend = { title: string; unit: string; items: LegendItem[] };

/** Report field -> attribute name; the clay field is called `clay` in the attribute names. */
function elementName(element: string): string {
  const key = element === "clayPercent" ? "clay" : element;
  return common.attributes[key as keyof typeof common.attributes] ?? element;
}

function unitText(unit: Unit): string {
  const label = common.units[unit];
  if (label === "") return interpolation.legend.noUnit;
  return fillTemplate(interpolation.legend.unit, { unit: label });
}

/** Legend of one element: a title, the unit and one row per class (color, class name, range). */
export function buildLegend(scale: ColorScale): Legend {
  return {
    title: fillTemplate(interpolation.legend.title, { element: elementName(scale.element) }),
    unit: unitText(scale.unit),
    items: scale.classes.map((cls) => ({
      color: cls.color,
      label: common.classes[cls.classKey as keyof typeof common.classes] ?? cls.classKey,
      range: formatInterval({ min: cls.min, max: cls.max }, scale.unit),
    })),
  };
}

/** Name of the element as shown to the user (map label, legend). */
export const elementDisplayName = elementName;
