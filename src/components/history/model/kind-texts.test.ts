import { describe, expect, it } from "vitest";
import { kindTexts } from "./kind-texts";

describe("history item kind texts", () => {
  it("CA08: keeps the analysis texts", () => {
    expect(kindTexts("analysis")).toMatchObject({ dateLabel: "Interpretada em", remove: { title: "Excluir análise?" } });
  });

  it("CA09: gives the sampling its own deletion texts, sharing the buttons", () => {
    const { dateLabel, remove } = kindTexts("sampling");
    expect(dateLabel).toBe("Alterada em");
    expect(remove).toMatchObject({ title: "Excluir amostragem?", label: "Excluir amostragem: {title}", confirm: "Excluir definitivamente", action: "Excluir" });
  });
});
