import { describe, expect, it } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import { MAX_SAMPLES } from "@/server/sampling/types";
import { addBlockedReason, addedSample } from "./samples-actions";
import { addSample } from "./samples-edit";
import { makeSample, makeState } from "./sampling-fixtures";

const stateWith = (count: number) => makeState(Array.from({ length: count }, (_, i) => makeSample(i + 1)))!;
const full = stateWith(MAX_SAMPLES);
const values = { ...full.samples[0]!.values, phosphorus: "99" };
const screen = (state = full) => ({ state, values, averageMode: false, formDetached: false });

describe("sample limit of a sampling", () => {
  it("still adds the last sample the server accepts", () => {
    expect(addSample(stateWith(MAX_SAMPLES - 1), values, false).samples).toHaveLength(MAX_SAMPLES);
  });

  it("never goes past the limit, keeping the form edits and the selection", () => {
    const next = addSample(full, values, false);
    expect(next.samples).toHaveLength(MAX_SAMPLES);
    expect(next.selectedId).toBe(full.selectedId);
    expect(next.samples[0]!.values.phosphorus).toBe("99");
  });

  it("changes nothing on screen when adding is refused", () => {
    expect(addedSample(screen())).toBeNull();
  });

  it("says why adding is blocked only at the limit", () => {
    expect(addBlockedReason(full)).toBe(fillTemplate(ptBR.csvImport.samples.addLimit, { max: MAX_SAMPLES }));
    expect(addBlockedReason(stateWith(MAX_SAMPLES - 1))).toBeNull();
    expect(addBlockedReason(null)).toBeNull();
  });
});
