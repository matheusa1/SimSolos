import { describe, expect, it } from "vitest";
import { mapItem } from "./fixtures";
import { popupAnchor, propertiesBounds, propertyBounds, propertyFeatures } from "./geometry";

const west = mapItem({ id: "w", polygon: { type: "Polygon", coordinates: [[[-52, -24], [-51, -24], [-51, -23], [-52, -24]]] } });
const east = mapItem({ id: "e", polygon: { type: "Polygon", coordinates: [[[-50, -26], [-49, -26], [-49, -25], [-50, -26]]] } });

describe("bounds", () => {
  it("CA04: bounds one property as [[west, south], [east, north]]", () => {
    expect(propertyBounds(west)).toEqual([[-52, -24], [-51, -23]]);
  });

  it("CA03: bounds all properties together", () => {
    expect(propertiesBounds([west, east])).toEqual([[-52, -26], [-49, -23]]);
  });

  it("CA11: there are no bounds without properties", () => {
    expect(propertiesBounds([])).toBeNull();
  });

  it("CA04: anchors the popup at the center of the property bounds", () => {
    expect(popupAnchor(west)).toEqual([-51.5, -23.5]);
  });
});

describe("propertyFeatures", () => {
  it("CA03: draws every polygon with its id, none selected", () => {
    expect(propertyFeatures([west, east], null)).toEqual({
      type: "FeatureCollection",
      features: [
        { type: "Feature", geometry: west.polygon, properties: { id: "w", selected: false } },
        { type: "Feature", geometry: east.polygon, properties: { id: "e", selected: false } },
      ],
    });
  });

  it("CA04: flags only the selected feature", () => {
    const flags = propertyFeatures([west, east], "e").features.map((feature) => feature.properties.selected);
    expect(flags).toEqual([false, true]);
  });
});
