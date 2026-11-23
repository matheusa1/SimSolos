import { describe, expect, it } from "vitest";
import { composeAnnouncement } from "./samples-announcement";

describe("composeAnnouncement", () => {
  it("CA11: puts the notice before the model text when there is a sampling", () => {
    expect(composeAnnouncement("Média das amostras desativada", "Amostra 3 de 8: Talhão 3")).toBe(
      "Média das amostras desativada. Amostra 3 de 8: Talhão 3",
    );
  });

  it("uses only the model text without a notice", () => {
    expect(composeAnnouncement("", "Amostra 1 de 2: A")).toBe("Amostra 1 de 2: A");
  });

  it("uses only the notice without a sampling", () => {
    expect(composeAnnouncement("Amostragem descartada", null)).toBe("Amostragem descartada");
    expect(composeAnnouncement("", null)).toBe("");
  });
});
