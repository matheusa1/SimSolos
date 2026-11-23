import { describe, expect, it } from "vitest";
import { products, type ProductKind } from "@/reference-data";
import { simulateLiming } from "@/server/simulations/liming";
import { simulatePhosphorus } from "@/server/simulations/phosphorus";
import {
  applyFieldChange,
  buildPayload,
  canToggleProduct,
  checkedProductIds,
  defaultParamValues,
  errorSummary,
  errorsAt,
  gypsumFormView,
  gypsumMethodOptions,
  initialFormValues,
  initialProductsState,
  PRICE_FIELD,
  productErrorPath,
  productParamFields,
  productsHint,
  restoreProductDefaults,
  selectedGypsumMethod,
  toggleProduct,
  updateProductParam,
} from "./simulation-form-model";

const kinds: ProductKind[] = ["phosphorus", "potassium", "lime", "gypsum"];

function checkAll(kind: ProductKind) {
  return products[kind].reduce(
    (state, product) => toggleProduct(kind, state, product.id, true),
    initialProductsState(kind),
  );
}

describe("initialProductsState", () => {
  it.each(kinds)("should check only the first catalog product of %s", (kind) => {
    const state = initialProductsState(kind);

    expect(checkedProductIds(kind, state)).toEqual([products[kind][0]!.id]);
    expect(Object.keys(state)).toEqual(products[kind].map((product) => product.id));
  });

  it("should prefill every product with its catalog values as pt-BR strings", () => {
    const state = initialProductsState("lime");

    expect(state.dolomiticLime!.params).toEqual({ prnt: "85", caoPercent: "30", mgoPercent: "18", pricePerTon: "" });
    expect(state.calciticLime!.params).toEqual({ prnt: "90", caoPercent: "42", mgoPercent: "4", pricePerTon: "" });
    expect(state.calciticLime!.checked).toBe(false);
  });

  it("should prefill only the editable params of each kind", () => {
    expect(defaultParamValues("phosphorus", "tripleSuperphosphate")).toEqual({
      p2o5Percent: "46",
      efficiencyPercent: "30",
      pricePerTon: "",
    });
    expect(defaultParamValues("potassium", "potassiumChloride")).toEqual({
      k2oPercent: "60",
      efficiencyPercent: "70",
      pricePerTon: "",
    });
    expect(defaultParamValues("gypsum", "highPurityGypsum")).toEqual({
      calciumPercent: "20",
      sulfurPercent: "16",
      pricePerTon: "",
    });
  });

  it.each(kinds)("CA01: should keep the price out of the editable catalog fields of %s", (kind) => {
    expect(productParamFields(kind).map((field) => field.name)).not.toContain(PRICE_FIELD);
  });
});

describe("initialFormValues", () => {
  it("should prefill the depth and leave the soil values empty for phosphorus", () => {
    expect(initialFormValues("phosphorus")).toEqual({ current: "", clayBand: "", target: "", depthCm: "20" });
  });

  it("should default the potassium unit to cmolc/dm3", () => {
    expect(initialFormValues("potassium")).toEqual({
      current: "",
      potassiumUnit: "cmolc/dm3",
      clayBand: "",
      target: "",
      depthCm: "20",
    });
  });

  it("should prefill the target base saturation and depth for lime", () => {
    expect(initialFormValues("lime")).toEqual({
      baseSaturation: "",
      targetBaseSaturation: "70",
      potentialCec: "",
      depthCm: "20",
    });
  });

  it("should start gypsum on the calcium saturation (CTCe) method with every other field empty", () => {
    expect(initialFormValues("gypsum")).toEqual({
      method: "calciumCec",
      clayPercent: "",
      subsoilCalcium: "",
      subsoilMagnesium: "",
      subsoilPotassium: "",
      subsoilAluminum: "",
      subsoilAluminumSaturation: "",
    });
  });

  it("should offer the three gypsum methods, the default first", () => {
    expect(gypsumMethodOptions().map((option) => option.value)).toEqual(["calciumCec", "clay50", "clay60"]);
  });

  it("should make Ca/Mg/K/Al mandatory and hint accordingly only for the CTCe method", () => {
    expect(gypsumFormView({ method: "calciumCec" }).isCec).toBe(true);
    const clay = gypsumFormView({ method: "clay50" });
    expect(clay.isCec).toBe(false);
    expect(clay.subsoilHint).not.toBe(gypsumFormView({ method: "calciumCec" }).subsoilHint);
  });

  it("should fall back to the default method for unknown values", () => {
    expect(selectedGypsumMethod({ method: "clay60" })).toBe("clay60");
    expect(selectedGypsumMethod({ method: "x" })).toBe("calciumCec");
    expect(selectedGypsumMethod({})).toBe("calciumCec");
  });
});

describe("product selection", () => {
  it("should check another product while below the maximum", () => {
    const state = toggleProduct("lime", initialProductsState("lime"), "calciticLime", true);

    expect(checkedProductIds("lime", state)).toEqual(["dolomiticLime", "calciticLime"]);
  });

  it("should allow every catalog product to be checked (catalog is within the maximum)", () => {
    expect(checkedProductIds("phosphorus", checkAll("phosphorus"))).toEqual(products.phosphorus.map((p) => p.id));
  });

  it("should not uncheck the last checked product", () => {
    const state = initialProductsState("lime");

    expect(canToggleProduct("lime", state, "dolomiticLime")).toBe(false);
    expect(toggleProduct("lime", state, "dolomiticLime", false)).toBe(state);
  });

  it("should uncheck a product while more than the minimum is checked", () => {
    const state = toggleProduct("lime", initialProductsState("lime"), "calciticLime", true);
    const next = toggleProduct("lime", state, "dolomiticLime", false);

    expect(checkedProductIds("lime", next)).toEqual(["calciticLime"]);
  });

  it("should refuse to check beyond the maximum of 6 products", () => {
    const ids = ["a", "b", "c", "d", "e", "f", "g"];
    const state = Object.fromEntries(ids.map((id, index) => [id, { checked: index < 6, params: {} }]));
    const fakeCatalog = ids.map((id) => ({ id }));
    const original = products.lime;
    (products as Record<string, unknown>).lime = fakeCatalog;
    try {
      expect(canToggleProduct("lime", state, "g")).toBe(false);
      expect(toggleProduct("lime", state, "g", true)).toBe(state);
      expect(canToggleProduct("lime", state, "a")).toBe(true);
    } finally {
      (products as Record<string, unknown>).lime = original;
    }
  });

  it("should keep the edits of an unchecked product", () => {
    let state = toggleProduct("lime", initialProductsState("lime"), "calciticLime", true);
    state = updateProductParam(state, "calciticLime", "prnt", "95,5");
    state = toggleProduct("lime", state, "calciticLime", false);

    expect(state.calciticLime).toEqual({ checked: false, params: { prnt: "95,5", caoPercent: "42", mgoPercent: "4", pricePerTon: "" } });
  });

  it("should describe the selection limits", () => {
    expect(productsHint()).toBe("Selecione de 1 a 6 produtos.");
  });
});

describe("restoreProductDefaults", () => {
  it("should restore only the given product to its catalog values", () => {
    let state = initialProductsState("lime");
    state = updateProductParam(state, "dolomiticLime", "prnt", "70");
    state = updateProductParam(state, "calciticLime", "prnt", "99");
    state = restoreProductDefaults("lime", state, "dolomiticLime");

    expect(state.dolomiticLime).toEqual({
      checked: true,
      params: { prnt: "85", caoPercent: "30", mgoPercent: "18", pricePerTon: "" },
    });
    expect(state.calciticLime!.params.prnt).toBe("99");
  });

  it("CA09: should restore the catalog params but keep the typed price", () => {
    let state = initialProductsState("lime");
    state = updateProductParam(state, "dolomiticLime", "prnt", "70");
    state = updateProductParam(state, "dolomiticLime", PRICE_FIELD, "250,50");
    state = restoreProductDefaults("lime", state, "dolomiticLime");

    expect(state.dolomiticLime!.params).toEqual({ prnt: "85", caoPercent: "30", mgoPercent: "18", pricePerTon: "250,50" });
  });
});

describe("applyFieldChange", () => {
  it("should prefill the phosphorus target from the clay band", () => {
    const values = applyFieldChange("phosphorus", initialFormValues("phosphorus"), "clayBand", "lte15");

    expect(values).toMatchObject({ clayBand: "lte15", target: "22" });
    expect(applyFieldChange("phosphorus", values, "clayBand", "gt60").target).toBe("5");
  });

  it("should prefill the potassium target in cmolc/dm3 with a comma decimal", () => {
    const values = applyFieldChange("potassium", initialFormValues("potassium"), "clayBand", "gt35lte60");

    expect(values.target).toBe("0,3");
  });

  it("should keep the target editable after the prefill", () => {
    let values = applyFieldChange("phosphorus", initialFormValues("phosphorus"), "clayBand", "lte15");
    values = applyFieldChange("phosphorus", values, "target", "30,5");

    expect(values).toMatchObject({ clayBand: "lte15", target: "30,5" });
  });

  it("should not touch the target when the clay band is cleared or unknown", () => {
    const values = { ...initialFormValues("phosphorus"), target: "15" };

    expect(applyFieldChange("phosphorus", values, "clayBand", "").target).toBe("15");
    expect(applyFieldChange("phosphorus", values, "clayBand", "bogus").target).toBe("15");
  });

  it("should only set the field for other changes", () => {
    const values = applyFieldChange("lime", initialFormValues("lime"), "baseSaturation", "34,6");

    expect(values).toEqual({ ...initialFormValues("lime"), baseSaturation: "34,6" });
  });
});

describe("buildPayload", () => {
  it("should send only the checked products in catalog order with values as typed", () => {
    let state = initialProductsState("lime");
    state = toggleProduct("lime", state, "magnesianLime", true);
    state = updateProductParam(state, "magnesianLime", "prnt", "78,5");
    state = updateProductParam(state, "calciticLime", "prnt", "1");
    const values = { ...initialFormValues("lime"), baseSaturation: "34,6", potentialCec: "9,48" };

    expect(buildPayload("lime", values, state)).toEqual({
      productIds: ["dolomiticLime", "magnesianLime"],
      raw: {
        baseSaturation: "34,6",
        targetBaseSaturation: "70",
        potentialCec: "9,48",
        depthCm: "20",
        products: [
          { productId: "dolomiticLime", prnt: "85", caoPercent: "30", mgoPercent: "18", pricePerTon: "" },
          { productId: "magnesianLime", prnt: "78,5", caoPercent: "32", mgoPercent: "12", pricePerTon: "" },
        ],
      },
    });
  });

  it("CA02: should send the typed price as a raw string and accept an empty one", () => {
    let state = toggleProduct("lime", initialProductsState("lime"), "magnesianLime", true);
    state = updateProductParam(state, "magnesianLime", PRICE_FIELD, "310,5");
    const values = { ...initialFormValues("lime"), baseSaturation: "34,6", potentialCec: "9,48" };
    const { raw } = buildPayload("lime", values, state);

    expect(raw.products.map((product) => product.pricePerTon)).toEqual(["", "310,5"]);
    expect(simulateLiming(raw).ok).toBe(true);
  });

  it("should not send the clay band", () => {
    const values = applyFieldChange("phosphorus", initialFormValues("phosphorus"), "clayBand", "lte15");
    const { raw } = buildPayload("phosphorus", values, initialProductsState("phosphorus"));

    expect(raw).not.toHaveProperty("clayBand");
    expect(raw).toMatchObject({ target: "22" });
  });

  it("should be accepted by the server action", () => {
    const values = { ...initialFormValues("lime"), baseSaturation: "34,6", potentialCec: "9,48" };
    const response = simulateLiming(buildPayload("lime", values, checkAll("lime")).raw);

    expect(response.ok).toBe(true);
  });
});

describe("server field errors", () => {
  function failedPhosphorus() {
    let state = initialProductsState("phosphorus");
    state = toggleProduct("phosphorus", state, "monoammoniumPhosphate", true);
    state = updateProductParam(state, "monoammoniumPhosphate", "p2o5Percent", "abc");
    const values = { ...initialFormValues("phosphorus"), current: "5", target: "" };
    const { productIds, raw } = buildPayload("phosphorus", values, state);
    const response = simulatePhosphorus(raw);
    if (response.ok) throw new Error("expected failure");
    return { productIds, values, fieldErrors: response.fieldErrors };
  }

  it("should map a product error back to the product by its submitted position", () => {
    const { productIds, fieldErrors } = failedPhosphorus();

    expect(productErrorPath(productIds, "monoammoniumPhosphate", "p2o5Percent")).toBe("products.1.p2o5Percent");
    expect(errorsAt(fieldErrors, productErrorPath(productIds, "monoammoniumPhosphate", "p2o5Percent"))).toHaveLength(1);
    expect(errorsAt(fieldErrors, productErrorPath(productIds, "singleSuperphosphate", "p2o5Percent"))).toBeUndefined();
  });

  it("should map a price error to the product by its submitted position", () => {
    const ids = ["singleSuperphosphate", "monoammoniumPhosphate"];

    expect(productErrorPath(ids, "monoammoniumPhosphate", PRICE_FIELD)).toBe("products.1.pricePerTon");
  });

  it("should expose top-level field errors by name", () => {
    const { fieldErrors } = failedPhosphorus();

    expect(errorsAt(fieldErrors, "target")).toHaveLength(1);
    expect(errorsAt(fieldErrors, "current")).toBeUndefined();
  });
});

describe("errorSummary", () => {
  const values = initialFormValues("lime");

  it("should be null when there are no errors", () => {
    expect(errorSummary({}, values)).toBeNull();
  });

  it("should count a single visible field error", () => {
    expect(errorSummary({ baseSaturation: ["x"] }, values)).toEqual({
      fieldsText: "Corrija o campo indicado no formulário.",
      messages: [],
    });
  });

  it("should count top-level and product field errors together", () => {
    const summary = errorSummary({ baseSaturation: ["x"], "products.0.prnt": ["y"], "products.1.mgoPercent": ["z"] }, values);

    expect(summary).toEqual({ fieldsText: "Corrija os 3 campos indicados no formulário.", messages: [] });
  });

  it("should count a product price error as a field error", () => {
    expect(errorSummary({ "products.0.pricePerTon": ["x"] }, values)).toEqual({
      fieldsText: "Corrija o campo indicado no formulário.",
      messages: [],
    });
  });

  it("should list unique general messages not tied to a visible field", () => {
    const summary = errorSummary(
      { products: ["Selecione ao menos 1 produto."], "products.1.productId": ["Repetido."], "products.2.productId": ["Repetido."] },
      values,
    );

    expect(summary).toEqual({ fieldsText: null, messages: ["Selecione ao menos 1 produto.", "Repetido."] });
  });

  it("should combine field count and general messages", () => {
    expect(errorSummary({ potentialCec: ["x"], "": ["Entrada inválida."] }, values)).toEqual({
      fieldsText: "Corrija o campo indicado no formulário.",
      messages: ["Entrada inválida."],
    });
  });
});
