import { describe, expect, it } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import { parseInterpretationOverrides } from "./interpretation-overrides";

const message = ptBR.validation.invalidInterpretationOverrides;

describe("parseInterpretationOverrides", () => {
  it("should treat a missing value as no customization", () => {
    expect(parseInterpretationOverrides(undefined)).toEqual({ ok: true, data: {} });
  });

  it("should accept valid bounds of editable rules", () => {
    const raw = { "ph-cacl2": [4.8, 5.2, 5.6, 6.2] };
    expect(parseInterpretationOverrides(raw)).toEqual({ ok: true, data: raw });
  });

  it.each([
    ["unknown rule", { foo: [1, 2] }],
    ["wrong count", { "ph-cacl2": [4, 5] }],
    ["not ascending", { "ph-cacl2": [5, 4.5, 5.5, 6] }],
    ["out of range", { "ph-cacl2": [4.3, 5, 5.5, 15] }],
    ["clay rule", { clay: [20, 40, 60] }],
    ["text bounds", { "ph-cacl2": ["4,3", 5, 5.5, 6] }],
    ["too many decimals", { "ph-cacl2": [4.35, 5, 5.5, 6] }],
    ["not an object", [1, 2, 3]],
  ])("should reject %s", (_label, raw) => {
    const result = parseInterpretationOverrides(raw);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.interpretationOverrides).toEqual([message]);
  });
});
