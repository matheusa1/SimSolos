import type { PropertyMapItem } from "@/server/properties/property-map-repository";

export const mapItem = (over: Partial<PropertyMapItem> = {}): PropertyMapItem => ({
  id: "p1",
  name: "Sítio Boa Vista",
  municipality: "Maringá",
  notes: null,
  areaHa: 12.3456,
  createdAt: new Date("2026-01-01"),
  polygon: { type: "Polygon", coordinates: [[[0, 0], [2, 0], [2, 4], [0, 0]]] },
  samplingCount: 0,
  positionedPoints: 0,
  ...over,
});
