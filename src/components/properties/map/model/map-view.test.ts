import { describe, expect, it } from "vitest";
import { mapItem } from "./fixtures";
import { propertyMapView, propertyRows } from "./map-view";

describe("propertyRows", () => {
  it("CA02: keeps the received order with name, municipality and area in pt-BR", () => {
    const rows = propertyRows([mapItem({ id: "b", name: "B" }), mapItem({ id: "a", name: "A", areaHa: 1234.5 })]);
    expect(rows).toEqual([
      { id: "b", name: "B", municipality: "Maringá", area: "12,35 ha" },
      { id: "a", name: "A", municipality: "Maringá", area: "1.234,50 ha" },
    ]);
  });

  it("CA02: a missing municipality reads as not informed", () => {
    expect(propertyRows([mapItem({ municipality: null })])).toMatchObject([{ municipality: "Não informado" }]);
  });
});

describe("propertyMapView", () => {
  it("CA02: properties are the list state, carrying the items", () => {
    const items = [mapItem()];
    expect(propertyMapView({ ok: true, data: items })).toEqual({ kind: "list", items });
  });

  it("CA11: no properties is the empty state", () => {
    expect(propertyMapView({ ok: true, data: [] })).toEqual({ kind: "empty" });
  });

  it("CA14: a failed load is unavailable", () => {
    expect(propertyMapView({ ok: false, reason: "unavailable" })).toEqual({ kind: "unavailable" });
    expect(propertyMapView({ ok: false, reason: "notFound" })).toEqual({ kind: "unavailable" });
  });

  it("an ended session asks to sign in", () => {
    expect(propertyMapView({ ok: false, reason: "unauthenticated" })).toEqual({ kind: "signIn" });
  });

  it("CA12: a visitor has no list", () => {
    expect(propertyMapView("visitor")).toEqual({ kind: "visitor" });
  });
});
