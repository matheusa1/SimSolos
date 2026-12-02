import { describe, expect, it } from "vitest";
import { createSamplesState } from "./samples-state";
import { linkForSampling } from "./sampling-link";

const link = { id: "p1", name: "Sítio" };

describe("sampling link", () => {
  it("keeps the link chosen in the wizard for a new sampling", () => {
    const state = createSamplesState([{ id: "s1" } as never]);
    expect(linkForSampling(state, link)).toEqual(link);
  });

  it("has no link when there is no sampling (discarded or empty)", () => {
    expect(linkForSampling(null, link)).toBeNull();
  });
});
