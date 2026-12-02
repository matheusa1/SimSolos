import { describe, expect, it } from "vitest";
import type { PropertySummary } from "@/server/properties/properties-repository";
import { propertiesListView } from "./list-view";

const property = (over: Partial<PropertySummary>): PropertySummary => ({
  id: "p1",
  name: "Sítio Boa Vista",
  municipality: "Lavras",
  notes: null,
  areaHa: 12.3456,
  createdAt: new Date("2026-01-01"),
  ...over,
});

describe("propertiesListView", () => {
  it("CA03: lists rows in the received order with name, municipality and area in pt-BR", () => {
    const view = propertiesListView({ ok: true, data: [property({ id: "b", name: "B" }), property({ id: "a", name: "A", areaHa: 1234.5 })] });
    expect(view).toEqual({
      kind: "list",
      rows: [
        { id: "b", name: "B", municipality: "Lavras", area: "12,35 ha" },
        { id: "a", name: "A", municipality: "Lavras", area: "1.234,50 ha" },
      ],
    });
  });

  it("CA03: a missing municipality reads as not informed", () => {
    const view = propertiesListView({ ok: true, data: [property({ municipality: null })] });
    expect(view).toMatchObject({ rows: [{ municipality: "Não informado" }] });
  });

  it("CA04: no properties is the empty state", () => {
    expect(propertiesListView({ ok: true, data: [] })).toEqual({ kind: "empty" });
  });

  it("CA17: a failed load is unavailable", () => {
    expect(propertiesListView({ ok: false, reason: "unavailable" })).toEqual({ kind: "unavailable" });
    expect(propertiesListView({ ok: false, reason: "notFound" })).toEqual({ kind: "unavailable" });
  });

  it("an ended session asks to sign in", () => {
    expect(propertiesListView({ ok: false, reason: "unauthenticated" })).toEqual({ kind: "signIn" });
  });
});
