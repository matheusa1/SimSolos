import { describe, expect, it } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import type { LinkedProperty } from "../../model/property-link";
import { createSamplesState } from "../../model/samples-state";
import { makeSample } from "./sample-fixtures";
import { interpolationTarget } from "./interpolation-target";

const PROPERTY: LinkedProperty = { id: "p1", name: "Fazenda Boa Vista" };
const state = (...ids: string[]) => createSamplesState(ids.map((id) => makeSample(id, {}, id === "a" ? { lng: -51, lat: -24 } : null)))!;

describe("interpolation target (CA01)", () => {
  it.each([
    ["a visitor", false, PROPERTY, state("a")],
    ["no linked property", true, null, state("a")],
    ["no sampling", true, PROPERTY, null],
  ])("is absent for %s", (_case, authenticated, linked, current) => {
    expect(interpolationTarget(authenticated, linked, current)).toBeNull();
  });

  it("is enabled when some sample has a position, listing only those", () => {
    const target = interpolationTarget(true, PROPERTY, state("a", "b"))!;
    expect(target.enabled).toBe(true);
    expect(target.disabledReason).toBeNull();
    expect(target.positioned.map((sample) => sample.id)).toEqual(["a"]);
  });

  it("is disabled with the reason when no sample has a position", () => {
    const target = interpolationTarget(true, PROPERTY, state("b", "c"))!;
    expect(target.enabled).toBe(false);
    expect(target.disabledReason).toBe(ptBR.interpolation.openDisabledNoPosition);
    expect(target.positioned).toEqual([]);
  });
});
