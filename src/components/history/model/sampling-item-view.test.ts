import { describe, expect, it } from "vitest";
import type { SamplingListItem } from "@/server/history/history-types";
import { samplingItemView } from "./sampling-item-view";

const item: SamplingListItem = {
  kind: "sampling",
  id: "3f2b8c1a-0000-4000-8000-0000000000aa",
  name: "Talhão norte",
  propertyName: null,
  sampleCount: 12,
  placedCount: 9,
  updatedAt: new Date("2026-11-30T17:05:00Z"),
};

describe("sampling history item view", () => {
  it("CA08: uses the sampling name as title and marks the item as a sampling", () => {
    expect(samplingItemView(item)).toMatchObject({ kind: "sampling", id: item.id, title: "Talhão norte" });
  });

  it("CA04: uses a fixed label when the name is empty, the date stays on its own line", () => {
    expect(samplingItemView({ ...item, name: "" }).title).toBe("Amostragem sem nome");
  });

  it("CA04: counts the samples and how many are placed", () => {
    expect(samplingItemView(item).detailText).toBe("12 amostras, 9 posicionadas");
  });

  it("CA04: uses the singular forms", () => {
    expect(samplingItemView({ ...item, sampleCount: 1, placedCount: 1 }).detailText).toBe("1 amostra, 1 posicionada");
  });

  it("CA07: shows the property name when linked, nothing otherwise", () => {
    expect(samplingItemView({ ...item, propertyName: "Sítio Boa Vista" }).propertyText).toBe("Propriedade: Sítio Boa Vista");
    expect(samplingItemView(item).propertyText).toBeNull();
  });

  it("CA04: carries the last change as ISO text and the link that opens the sampling", () => {
    const view = samplingItemView(item);
    expect(view.interpretedAt).toBe("2026-11-30T17:05:00.000Z");
    expect(view.openHref).toBe(`/analysis?sampling=${item.id}`);
  });

  it("has no name to rename and no lab summary", () => {
    expect(samplingItemView(item)).toMatchObject({ name: "", sampleText: null, summary: [] });
  });
});
