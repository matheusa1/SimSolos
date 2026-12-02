import { describe, expect, it } from "vitest";
import { createSamplesState } from "./samples-state";
import { linkAfter, linkForSampling, propertyIdToSend } from "./sampling-link";

const link = { id: "p1", name: "Sítio" };

describe("sampling link", () => {
  it("keeps the link chosen in the wizard for a new sampling", () => {
    const state = createSamplesState([{ id: "s1" } as never]);
    expect(linkForSampling(state, link)).toEqual(link);
  });

  it("has no link when there is no sampling (discarded or empty)", () => {
    expect(linkForSampling(null, link)).toBeNull();
  });

  it("CA16: sends the id of the linked property", () => {
    expect(propertyIdToSend(link, false)).toBe("p1");
  });

  it("CA16: sends nothing without a link", () => {
    expect(propertyIdToSend(null, false)).toBeUndefined();
  });

  it("CA16: sends nothing when the history is skipped (visitor or unconfirmed session)", () => {
    expect(propertyIdToSend(link, true)).toBeUndefined();
  });

  it("CA13: discarding the sampling clears the link", () => {
    expect(linkAfter({ type: "discarded" })).toBeNull();
  });

  it("CA13: a new sampling without link starts unlinked", () => {
    const state = createSamplesState([{ id: "s1" } as never]);
    expect(linkAfter({ type: "applied", state, linked: null })).toBeNull();
  });

  it("CA13: a new sampling keeps the link it was imported with", () => {
    const state = createSamplesState([{ id: "s1" } as never]);
    expect(linkAfter({ type: "applied", state, linked: link })).toEqual(link);
  });
});
