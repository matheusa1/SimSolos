import { describe, expect, it } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import { makeSample } from "./sample-fixtures";
import { popupLines } from "./popup-text";

describe("popupLines", () => {
  it("CA08: shows the name and the value as typed with its unit", () => {
    expect(popupLines(makeSample("a", { phosphorus: "12,5" }), "phosphorus")).toEqual({ name: "Plot a", value: "12,5 mg/dm³" });
  });

  it("CA08: keeps potassium in the original unit of the report", () => {
    const sample = makeSample("a", { potassium: "78", potassiumUnit: "mg/dm3" });
    expect(popupLines(sample, "potassium").value).toBe("78 mg/dm³");
  });

  it("shows potassium in cmolc/dm3 when that is the report unit", () => {
    expect(popupLines(makeSample("a", { potassium: "0,3" }), "potassium").value).toBe("0,3 cmolc/dm³");
  });

  it("omits the unit for pH", () => {
    expect(popupLines(makeSample("a", { phCaCl2: "5,2" }), "phCaCl2").value).toBe("5,2");
  });

  it("shows the no-value text when the field is empty", () => {
    expect(popupLines(makeSample("a"), "carbon").value).toBe(ptBR.interpolation.noValue);
  });
});
