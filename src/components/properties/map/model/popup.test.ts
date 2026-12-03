import { describe, expect, it } from "vitest";
import { mapItem } from "./fixtures";
import { propertyPopup } from "./popup";

describe("propertyPopup", () => {
  it("CA05: shows name, municipality, notes, area, counts and hectares per point", () => {
    const item = mapItem({ notes: "Talhão norte", areaHa: 12.5, samplingCount: 2, positionedPoints: 2 });
    expect(propertyPopup(item)).toEqual({
      name: "Sítio Boa Vista",
      municipality: "Maringá",
      notes: "Talhão norte",
      area: "12,50 ha",
      samplingCount: 2,
      positionedPoints: 2,
      hectaresPerPoint: "6,25 ha",
    });
  });

  it("CA05: leaves notes out when there are none", () => {
    expect(propertyPopup(mapItem({ notes: null }))).not.toHaveProperty("notes");
  });

  it("CA05: a missing municipality reads as not informed", () => {
    expect(propertyPopup(mapItem({ municipality: null })).municipality).toBe("Não informado");
  });

  it("CA06: without positioned points, hectares per point is not available", () => {
    const popup = propertyPopup(mapItem({ samplingCount: 0, positionedPoints: 0 }));
    expect(popup).toMatchObject({ samplingCount: 0, positionedPoints: 0, hectaresPerPoint: "Não disponível" });
  });
});
