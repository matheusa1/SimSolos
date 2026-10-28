import { describe, expect, it } from "vitest";
import { defaultCorrectionConfig } from "@/server/analysis/defaults";
import { correctionConfigSchema } from "@/server/schemas/analysis";
import { initialAnalysisValues } from "./analysis-form-model";
import {
  applyDraft,
  configErrorPath,
  configParamSpecs,
  createDraft,
  initialConfigValues,
  productOptions,
  selectConfigProduct,
  toRawConfig,
  updateConfigField,
} from "./correction-config-model";

const initial = () => initialConfigValues(defaultCorrectionConfig());

describe("initialConfigValues", () => {
  it("stringifies the server defaults including the potassium saturation target", () => {
    expect(initial()).toEqual({
      lime: { productId: "dolomiticLime", prnt: "85", caoPercent: "30", mgoPercent: "18" },
      phosphorus: { productId: "singleSuperphosphate", p2o5Percent: "18", efficiencyPercent: "30", targetMgDm3: "" },
      potassium: { productId: "potassiumChloride", k2oPercent: "60", efficiencyPercent: "70", targetSaturationPercent: "2,5" },
    });
  });

  it("writes decimals with a comma", () => {
    const defaults = defaultCorrectionConfig();
    const values = initialConfigValues({ ...defaults, lime: { ...defaults.lime, prnt: 87.5 } });
    expect(values.lime.prnt).toBe("87,5");
  });

  it("keeps the potassium saturation target sent by the server", () => {
    const defaults = defaultCorrectionConfig();
    const values = initialConfigValues({ ...defaults, potassium: { ...defaults.potassium, targetSaturationPercent: 3 } });
    expect(values.potassium.targetSaturationPercent).toBe("3");
  });
});

describe("selectConfigProduct", () => {
  it("refills the catalog parameters of the chosen product", () => {
    const edited = updateConfigField(initial(), "lime", "prnt", "99");
    const next = selectConfigProduct(edited, "lime", "calciticLime");
    expect(next.lime).toEqual({ productId: "calciticLime", prnt: "90", caoPercent: "42", mgoPercent: "4" });
  });

  it("keeps the target typed by the user", () => {
    const edited = updateConfigField(initial(), "phosphorus", "targetMgDm3", "15");
    const next = selectConfigProduct(edited, "phosphorus", "tripleSuperphosphate");
    expect(next.phosphorus).toEqual({
      productId: "tripleSuperphosphate",
      p2o5Percent: "46",
      efficiencyPercent: "30",
      targetMgDm3: "15",
    });
  });

  it("only changes the id when the product is not in the catalog", () => {
    const next = selectConfigProduct(initial(), "potassium", "unknown");
    expect(next.potassium).toEqual({ ...initial().potassium, productId: "unknown" });
  });

  it("leaves other sections untouched", () => {
    const values = initial();
    const next = selectConfigProduct(values, "potassium", "potassiumSulfate");
    expect(next.lime).toBe(values.lime);
    expect(next.phosphorus).toBe(values.phosphorus);
  });
});

describe("updateConfigField", () => {
  it("changes one field without mutating the previous state", () => {
    const values = initial();
    const next = updateConfigField(values, "potassium", "k2oPercent", "58,5");
    expect(next.potassium.k2oPercent).toBe("58,5");
    expect(values.potassium.k2oPercent).toBe("60");
  });
});

describe("toRawConfig", () => {
  it("is accepted by the server schema with blank targets", () => {
    const parsed = correctionConfigSchema.safeParse(toRawConfig(initial()));
    expect(parsed.success).toBe(true);
    expect(parsed.data?.phosphorus.targetMgDm3).toBeUndefined();
  });

  it("copies every section", () => {
    const values = initial();
    const raw = toRawConfig(values);
    expect(raw).toEqual(values);
    expect(raw.lime).not.toBe(values.lime);
  });
});

describe("config metadata", () => {
  it("builds the server error key of a field", () => {
    expect(configErrorPath("lime", "prnt")).toBe("lime.prnt");
  });

  it("lists the catalog products of each section", () => {
    expect(productOptions("potassium")).toEqual([
      { value: "potassiumChloride", label: "Cloreto de potássio" },
      { value: "potassiumSulfate", label: "Sulfato de potássio" },
    ]);
  });

  it("marks only the targets as optional", () => {
    const optional = configParamSpecs("phosphorus").filter((spec) => !spec.required);
    expect(optional.map((spec) => spec.name)).toEqual(["targetMgDm3"]);
  });
});

describe("draft", () => {
  it("applies the modal V% target and settings on confirm", () => {
    const values = initialAnalysisValues();
    const draft = createDraft(values, initial());
    const edited = { targetBaseSaturation: "60", config: selectConfigProduct(draft.config, "lime", "magnesianLime") };
    const applied = applyDraft(values, edited);
    expect(applied.values.targetBaseSaturation).toBe("60");
    expect(applied.values.phosphorus).toBe(values.phosphorus);
    expect(applied.config.lime.productId).toBe("magnesianLime");
  });

  it("starts from the current V% target and settings", () => {
    const values = { ...initialAnalysisValues(), targetBaseSaturation: "65" };
    const config = initial();
    expect(createDraft(values, config)).toEqual({ targetBaseSaturation: "65", config });
  });

  it("prefills attainable phosphorus from the clay calculated by sand and silt", () => {
    const values = { ...initialAnalysisValues(), sandPercent: "28", siltPercent: "30" };
    expect(createDraft(values, initial()).config.phosphorus.targetMgDm3).toBe("10");
  });

  it("does not overwrite an attainable phosphorus value edited by the user", () => {
    const values = { ...initialAnalysisValues(), sandPercent: "28", siltPercent: "30" };
    const config = updateConfigField(initial(), "phosphorus", "targetMgDm3", "15");
    expect(createDraft(values, config).config.phosphorus.targetMgDm3).toBe("15");
  });
});
