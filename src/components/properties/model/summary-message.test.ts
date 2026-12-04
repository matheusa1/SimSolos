import { describe, expect, it } from "vitest";
import type { DrawSummary } from "./draw-summary";
import { summaryAreaText, summaryMessage, summaryText } from "./summary-message";

function summary(overrides: Partial<DrawSummary>): DrawSummary {
  return {
    status: "empty",
    vertexCount: 0,
    closed: false,
    areaHectares: 0,
    areaDisplay: 0,
    selfIntersecting: false,
    ...overrides,
  };
}

describe("summaryMessage", () => {
  it("CA18: maps each status to its announce key", () => {
    const statuses = ["empty", "drawing", "closed", "selfIntersecting", "tooFewVertices"] as const;
    for (const status of statuses) expect(summaryMessage(summary({ status })).key).toBe(status);
  });

  it("CA18: formats count and area in pt-BR with 2 decimals and grouping", () => {
    const message = summaryMessage(summary({ status: "drawing", vertexCount: 4, areaDisplay: 1234.5 }));
    expect(message.values).toEqual({ count: "4", vertices: "4 vértices", area: "1.234,50" });
  });
});

describe("summaryAreaText", () => {
  it("CA05: shows the area in hectares formatted in pt-BR", () => {
    expect(summaryAreaText(summary({ status: "drawing", areaDisplay: 98.76 }))).toBe("Área: 98,76 ha");
  });

  it("shows zero hectares on an empty draft", () => {
    expect(summaryAreaText(summary({}))).toBe("Área: 0,00 ha");
  });
});

describe("summaryText", () => {
  it("CA18: fills the drawing template with vertices and area", () => {
    const text = summaryText(summary({ status: "drawing", vertexCount: 5, areaDisplay: 12.3 }));
    expect(text).toBe("5 vértices. Área estimada 12,30 ha.");
  });

  it("CA18: announces the closed polygon area", () => {
    const text = summaryText(summary({ status: "closed", vertexCount: 3, areaDisplay: 0.5 }));
    expect(text).toBe("Contorno fechado. Área estimada 0,50 ha.");
  });

  it("CA18: uses the singular for a single vertex", () => {
    const text = summaryText(summary({ status: "tooFewVertices", vertexCount: 1 }));
    expect(text).toBe("1 vértice. Adicione pelo menos 3 vértices para formar uma área.");
  });

  it("CA18: uses the plural for two vertices", () => {
    const text = summaryText(summary({ status: "tooFewVertices", vertexCount: 2 }));
    expect(text).toBe("2 vértices. Adicione pelo menos 3 vértices para formar uma área.");
  });

  it("uses the fixed text when the status has no placeholders", () => {
    expect(summaryText(summary({ status: "selfIntersecting" }))).toBe("Atenção: o contorno cruza a si mesmo.");
  });
});
