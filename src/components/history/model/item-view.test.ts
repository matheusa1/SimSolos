import { describe, expect, it } from "vitest";
import type { AnalysisListItem } from "@/server/history/types";
import { historyItemView } from "./item-view";

const item: AnalysisListItem & { kind: "analysis" } = {
  kind: "analysis",
  id: "3f2b8c1a-0000-4000-8000-000000000001",
  name: "Talhão norte",
  sampleLabel: "T1",
  propertyName: null,
  lastInterpretedAt: new Date("2026-11-30T17:05:00Z"),
  summary: { clayPercent: 45, phosphorus: 4, potassium: 0.15, potassiumUnit: "cmolc/dm3", phCaCl2: 4.8, carbon: 18 },
};

describe("history item view", () => {
  it("CA13: shows the name as title and the sample label next to it", () => {
    const view = historyItemView(item);
    expect(view.title).toBe("Talhão norte");
    expect(view.sampleText).toBe("Amostra: T1");
    expect(view.name).toBe("Talhão norte");
  });

  it("CA13: falls back to the sample label, without repeating it", () => {
    const view = historyItemView({ ...item, name: null });
    expect(view).toMatchObject({ title: "T1", sampleText: null, name: "" });
  });

  it("CA13: falls back to a generic title", () => {
    const view = historyItemView({ ...item, name: null, sampleLabel: null });
    expect(view).toMatchObject({ title: "Análise sem nome", sampleText: null });
  });

  it("CA13: carries the instant as ISO text and the link that reopens the analysis", () => {
    const view = historyItemView(item);
    expect(view.interpretedAt).toBe("2026-11-30T17:05:00.000Z");
    expect(view.openHref).toBe(`/analysis?analysis=${item.id}`);
  });

  it("CA13: summarizes the main report values in pt-BR with units", () => {
    expect(historyItemView(item).summary).toEqual([
      { key: "clayPercent", label: "Teor de argila", value: "45,0%" },
      { key: "phCaCl2", label: "pH em CaCl₂", value: "4,8" },
      { key: "phosphorus", label: "Fósforo (P)", value: "4,0 mg/dm³" },
      { key: "potassium", label: "Potássio (K⁺)", value: "0,15 cmolc/dm³" },
      { key: "carbon", label: "Carbono (C)", value: "18,0 g/dm³" },
    ]);
  });

  it("CA13: uses the potassium unit of the report", () => {
    const view = historyItemView({ ...item, summary: { ...item.summary, potassium: 58.5, potassiumUnit: "mg/dm3" } });
    expect(view.summary[3]?.value).toBe("58,5 mg/dm³");
  });

  it("CA16: shows the property name when the analysis is linked", () => {
    expect(historyItemView({ ...item, propertyName: "Sítio Boa Vista" }).propertyText).toBe("Propriedade: Sítio Boa Vista");
  });

  it("CA16: shows nothing extra without a property", () => {
    expect(historyItemView(item).propertyText).toBeNull();
  });

  it("CA04: marks analyses and has no sampling detail line", () => {
    expect(historyItemView(item)).toMatchObject({ kind: "analysis", detailText: null });
  });

  it("CA04: gives a sampling its own view", () => {
    const sampling = { kind: "sampling", id: "s1", fileName: "a.csv", propertyName: null, sampleCount: 2, placedCount: 0, updatedAt: item.lastInterpretedAt } as const;
    expect(historyItemView(sampling)).toMatchObject({ kind: "sampling", title: "a.csv", openHref: "/analysis?sampling=s1" });
  });
});
