import { describe, expect, it } from "vitest";
import type { LinkedProperty } from "../../model/property-link";
import { createSamplesState } from "../../model/samples-state";
import { makeSample } from "./sample-fixtures";
import { interpolationTarget } from "./interpolation-target";

const PROPERTY: LinkedProperty = { id: "p1", name: "Fazenda Boa Vista" };
/** Ids starting with "p" are positioned. */
const state = (...ids: string[]) =>
  createSamplesState(ids.map((id) => makeSample(id, {}, id.startsWith("p") ? { lng: -51, lat: -24 } : null)))!;

describe("interpolation target (CA01)", () => {
  it.each([
    ["a visitor", false, PROPERTY, state("p1")],
    ["no linked property", true, null, state("p1")],
    ["no sampling", true, PROPERTY, null],
  ])("is absent for %s", (_case, authenticated, linked, current) => {
    expect(interpolationTarget(authenticated, linked, current)).toBeNull();
  });

  it("is enabled with three positioned samples, listing only those", () => {
    const target = interpolationTarget(true, PROPERTY, state("p1", "p2", "p3", "x"))!;
    expect(target.enabled).toBe(true);
    expect(target.disabledReason).toBeNull();
    expect(target.positioned.map((sample) => sample.id)).toEqual(["p1", "p2", "p3"]);
  });

  it.each([
    ["no positioned sample", state("a", "b", "c")],
    ["one positioned sample", state("p1", "b", "c")],
    ["two positioned samples", state("p1", "p2", "c")],
  ])("is disabled with the reason with %s", (_case, current) => {
    const target = interpolationTarget(true, PROPERTY, current)!;
    expect(target.enabled).toBe(false);
    expect(target.disabledReason).toBe("Posicione ao menos 3 amostras no mapa para ver a interpolação.");
  });
});
