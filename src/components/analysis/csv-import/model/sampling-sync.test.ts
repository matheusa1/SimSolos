import { describe, expect, it } from "vitest";
import { makeSample, makeState } from "./sampling-fixtures";
import { needsSync } from "./sampling-sync";
import { selectSample, updateSelectedValues } from "./samples-state";

const linked = { id: "p1", name: "Farm" };
const base = makeState([makeSample(1), makeSample(2)])!;
const moved = { ...base, samples: [{ ...base.samples[0]!, location: { lng: 1, lat: 2 } }, base.samples[1]!] };

describe("needsSync", () => {
  it("is true when a position changes", () => {
    expect(needsSync(base, moved, linked, linked)).toBe(true);
  });

  it("is true when the link changes", () => {
    expect(needsSync(base, base, linked, { id: "p2", name: "Other" })).toBe(true);
    expect(needsSync(base, base, linked, null)).toBe(true);
  });

  it("is false when only the selection changes", () => {
    expect(needsSync(base, selectSample(base, "sample-2"), linked, linked)).toBe(false);
  });

  it("is false when only values change", () => {
    const edited = updateSelectedValues(base, { ...base.samples[0]!.values, phosphorus: "99" });
    expect(needsSync(base, edited, linked, linked)).toBe(false);
  });

  it("is false when the link name alone changes", () => {
    expect(needsSync(base, base, linked, { id: "p1", name: "Renamed" })).toBe(false);
  });

  it("is true when the list appears or disappears", () => {
    expect(needsSync(null, base, linked, linked)).toBe(true);
    expect(needsSync(base, null, linked, linked)).toBe(true);
    expect(needsSync(null, null, null, null)).toBe(false);
  });
});
