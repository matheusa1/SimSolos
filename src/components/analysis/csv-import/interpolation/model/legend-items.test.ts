import { describe, expect, it } from "vitest";
import { buildColorScale } from "@/interpolation/color-scale";
import { buildLegend } from "./legend-items";

describe("buildLegend", () => {
  it("CA09: one item per class with color, pt-BR label and formatted range", () => {
    const scale = buildColorScale("carbon", null)!;
    const legend = buildLegend(scale);
    expect(legend.items).toHaveLength(scale.classes.length);
    expect(legend.items.map((item) => item.color)).toEqual(scale.colors);
    expect(legend.items[0]?.label).toBe("Baixo");
    expect(legend.items[0]?.range).toMatch(/^≤ /);
    expect(legend.items.at(-1)?.range).toMatch(/^> /);
  });

  it("CA09: names the element and the unit", () => {
    const legend = buildLegend(buildColorScale("phosphorus", null)!);
    expect(legend.title).toContain("Fósforo");
    expect(legend.unit).toBe("Unidade: mg/dm³");
  });

  it("says there is no unit for pH", () => {
    expect(buildLegend(buildColorScale("phCaCl2", null)!).unit).toBe("sem unidade (adimensional)");
  });

  it("names clay by its attribute", () => {
    expect(buildLegend(buildColorScale("clayPercent", null)!).title).toContain("argila");
  });
});
