import { describe, expect, it } from "vitest";
import {
  ANALYSIS_NAME_MAX_LENGTH,
  isAnalysisId,
  normalizeAnalysisName,
  normalizeSampleLabel,
  SAMPLE_LABEL_MAX_LENGTH,
} from "./fields";

describe("history fields", () => {
  it.each([
    ["  Talhão 3  ", { ok: true, value: "Talhão 3" }],
    ["   ", { ok: true, value: null }],
    [undefined, { ok: true, value: null }],
    [null, { ok: true, value: null }],
    [42, { ok: false }],
  ])("normalizes the sample label %j", (raw, expected) => {
    expect(normalizeSampleLabel(raw)).toEqual(expected);
  });

  it("limits the sample label length after trimming", () => {
    expect(normalizeSampleLabel(` ${"a".repeat(SAMPLE_LABEL_MAX_LENGTH)} `)).toEqual({
      ok: true,
      value: "a".repeat(SAMPLE_LABEL_MAX_LENGTH),
    });
    expect(normalizeSampleLabel("a".repeat(SAMPLE_LABEL_MAX_LENGTH + 1))).toEqual({ ok: false });
  });

  it.each([
    [" Fazenda Boa Vista ", { ok: true, value: "Fazenda Boa Vista" }],
    ["", { ok: true, value: null }],
    [null, { ok: true, value: null }],
    [{ name: "x" }, { ok: false }],
    ["a".repeat(ANALYSIS_NAME_MAX_LENGTH + 1), { ok: false }],
  ])("CA16: normalizes the analysis name %j", (raw, expected) => {
    expect(normalizeAnalysisName(raw)).toEqual(expected);
  });

  it.each([
    [crypto.randomUUID(), true],
    ["not-a-uuid", false],
    ["' or 1=1 --", false],
    [123, false],
    [undefined, false],
  ])("CA18: recognizes %j as an analysis id: %s", (raw, expected) => {
    expect(isAnalysisId(raw)).toBe(expected);
  });
});
