import { describe, expect, it } from "vitest";
import { buildColorScale } from "@/interpolation/color-scale";
import type { InterpolationResult } from "@/interpolation/types";
import type { InterpolationState } from "./interpolation-state";
import { warningMessage } from "./warning-message";

const result = (extra: Partial<InterpolationResult> = {}): InterpolationResult => ({
  surface: { type: "FeatureCollection", features: [] },
  used: 3,
  issue: null,
  constant: false,
  ...extra,
});
const state = (extra: Partial<InterpolationResult> = {}, scale: InterpolationState["scale"] = buildColorScale("phosphorus", null)): InterpolationState => ({
  points: [],
  scale,
  result: result(extra),
});

describe("warningMessage", () => {
  it("CT05: warns about too few samples, naming the element", () => {
    expect(warningMessage(state({ issue: "tooFewSamples" }), "phosphorus")).toMatch(/ao menos 3 amostras.*Fósforo/i);
  });

  it("CT06: warns when the property is too small for cells", () => {
    expect(warningMessage(state({ issue: "noCells" }), "phosphorus")).toMatch(/pequena demais/);
  });

  it("informs that the surface is a single level when constant", () => {
    expect(warningMessage(state({ constant: true }), "phosphorus")).toMatch(/mesmo valor/);
  });

  it("warns that there is no color scale, ahead of the other messages", () => {
    expect(warningMessage(state({ issue: "tooFewSamples" }, null), "clayPercent")).toMatch(/escala de cores/);
  });

  it("has no warning for a regular surface", () => {
    expect(warningMessage(state(), "phosphorus")).toBeNull();
  });
});
