import { describe, expect, it } from "vitest";
import { AVERAGE_SOURCE, MANUAL_SOURCE, savedSource, sampleSource } from "./sample-label";
import { createSamplesState } from "./samples-state";
import { linkAfter, linkForSampling, locationToSend, propertyIdToSend } from "./sampling-link";

const link = { id: "p1", name: "Sítio" };
const SAMPLE = sampleSource({ name: "T1", location: null });

describe("sampling link", () => {
  it("keeps the link chosen in the wizard for a new sampling", () => {
    const state = createSamplesState([{ id: "s1" } as never]);
    expect(linkForSampling(state, link)).toEqual(link);
  });

  it("has no link when there is no sampling (discarded or empty)", () => {
    expect(linkForSampling(null, link)).toBeNull();
  });

  it("CA16: sends the id of the linked property", () => {
    expect(propertyIdToSend(link, SAMPLE, false)).toBe("p1");
  });

  it("CA16: sends nothing without a link", () => {
    expect(propertyIdToSend(null, SAMPLE, false)).toBeUndefined();
  });

  it("CA16: sends nothing when the history is skipped (visitor or unconfirmed session)", () => {
    expect(propertyIdToSend(link, SAMPLE, true)).toBeUndefined();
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

  it("CA16: sends nothing for a manual entry, even with a link still kept", () => {
    expect(propertyIdToSend(link, MANUAL_SOURCE, false)).toBeUndefined();
  });

  it("CA16: sends nothing for a reopened saved analysis", () => {
    expect(propertyIdToSend(link, savedSource("T1"), false)).toBeUndefined();
  });

  it("CA16: sends the id for the average of the sampling", () => {
    expect(propertyIdToSend(link, AVERAGE_SOURCE, false)).toBe("p1");
  });

  describe("CA09: locationToSend", () => {
    const point = { lng: -47.1, lat: -22.9 };
    const positioned = sampleSource({ name: "T1", location: point });

    it("sends the position of the selected plot when linked", () => {
      expect(locationToSend(link, positioned, false)).toEqual(point);
    });
    it("sends nothing without a link", () => {
      expect(locationToSend(null, positioned, false)).toBeUndefined();
    });
    it("sends nothing for the average", () => {
      expect(locationToSend(link, AVERAGE_SOURCE, false)).toBeUndefined();
    });
    it("sends nothing for a manual entry", () => {
      expect(locationToSend(link, MANUAL_SOURCE, false)).toBeUndefined();
    });
    it("sends nothing when the history is skipped", () => {
      expect(locationToSend(link, positioned, true)).toBeUndefined();
    });
    it("sends nothing for a plot without position", () => {
      expect(locationToSend(link, SAMPLE, false)).toBeUndefined();
    });
  });
});
