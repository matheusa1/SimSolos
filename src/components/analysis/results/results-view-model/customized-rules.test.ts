import { describe, expect, it } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import { customizedRulesNotice } from "./customized-rules";

const texts = ptBR.analysis.results.classification;

describe("customizedRulesNotice", () => {
  it("says nothing when the default table was used", () => {
    expect(customizedRulesNotice([], "current")).toBeNull();
    expect(customizedRulesNotice([], "saved")).toBeNull();
  });

  it("CA20: a new interpretation points to the references to see or restore the bounds it used", () => {
    expect(customizedRulesNotice(["phCaCl2"], "current")).toEqual({
      text: "Interpretação feita com valores personalizados em: pH em CaCl₂.",
      linkText: texts.customizedLink,
    });
  });

  it("CA14: a reopened result says it used the bounds saved with the analysis and that the references show the current ones", () => {
    expect(customizedRulesNotice(["phCaCl2", "potassium"], "saved")).toEqual({
      text: "Resultado recalculado com os valores personalizados salvos nesta análise em: pH em CaCl₂, Potássio (K⁺).",
      linkText: "Ver as faixas atuais na tela de referências",
    });
  });
});
