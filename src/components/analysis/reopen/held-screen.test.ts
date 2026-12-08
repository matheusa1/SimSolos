import { describe, expect, it } from "vitest";
import { defaultCorrectionConfig } from "@/server/analysis/defaults";
import { analysisAddress, canReleaseAddress, holdScreen, nextScreen, releaseAddress } from "./held-screen";
import type { AnalysisPageState } from "./page-state";
import { blankViewState } from "./view-state";

const ID = "0b8f1d0e-8f0a-4a43-9b0f-1f6f4a1c2d3e";
const reopened = (): AnalysisPageState => ({ kind: "reopened", id: ID, initial: blankViewState(defaultCorrectionConfig()) });
const open: Array<[string, string | null, () => AnalysisPageState]> = [
  ["blank", null, () => ({ kind: "blank" })],
  ["reopened", ID, reopened],
  ["unavailable", ID, () => ({ kind: "unavailable" })],
];
const messages = ["invite", "notFound"] as const;

describe("analysisAddress", () => {
  it("identifies the address by its analysis param", () => {
    expect(analysisAddress(undefined)).toBeNull();
    expect(analysisAddress("")).toBe("");
    expect(analysisAddress(ID)).toBe(ID);
    expect(analysisAddress(["a", "b"])).toBe('["a","b"]');
  });
});

describe("nextScreen", () => {
  it("ignores a render that brings the same server state", () => {
    const state = reopened();
    const held = holdScreen({ address: ID, state });
    expect(nextScreen(held, { address: ID, state })).toBe(held);
  });

  it.each(open)("CA14: a new render of the same address keeps the open %s screen", (_kind, address, make) => {
    const state = make();
    const held = holdScreen({ address, state });
    for (const incoming of [{ kind: "invite" }, { kind: "notFound" }, { kind: "unavailable" }, reopened()] as const) {
      const next = nextScreen(held, { address, state: incoming });
      expect(next.state).toBe(state);
      expect(next.generation).toBe(held.generation);
    }
  });

  it.each(messages)("shows what the server now says over the %s message, which holds nothing typed", (kind) => {
    const held = holdScreen({ address: ID, state: { kind } });
    const incoming = reopened();
    expect(nextScreen(held, { address: ID, state: incoming }).state).toBe(incoming);
  });

  it.each([
    ["to the plain screen", null, { kind: "blank" } as const],
    ["to another analysis", "other", { kind: "notFound" } as const],
  ])("moving %s replaces the screen and resets its state", (_to, address, state) => {
    const held = holdScreen({ address: ID, state: reopened() });
    const next = nextScreen(held, { address, state });
    expect(next.state).toBe(state);
    expect(next.generation).toBe(held.generation + 1);
  });
});

describe("a saved analysis asked while the screen has a sampling", () => {
  it("takes a new screen, so it is never written into the selected sample", () => {
    const held = holdScreen({ address: null, state: { kind: "blank" } });
    expect(nextScreen(held, { address: ID, state: reopened() }).generation).toBe(held.generation + 1);
  });
});

describe("releaseAddress", () => {
  it("CA14: after the saved analysis is closed, the plain address keeps the same screen", () => {
    const state = reopened();
    const released = releaseAddress(holdScreen({ address: ID, state }));
    const next = nextScreen(released, { address: null, state: { kind: "blank" } });
    expect(next.state).toBe(state);
    expect(next.generation).toBe(0);
  });

  it("CA14: opening the same analysis again afterwards is a new screen", () => {
    const released = releaseAddress(holdScreen({ address: ID, state: reopened() }));
    expect(nextScreen(released, { address: ID, state: reopened() }).generation).toBe(1);
  });

  it("releases only a reopened analysis that is still in the address", () => {
    const held = holdScreen({ address: ID, state: reopened() });
    expect(canReleaseAddress(held)).toBe(true);
    expect(canReleaseAddress(releaseAddress(held))).toBe(false);
    for (const [, address, make] of [open[0]!, open[2]!]) {
      expect(canReleaseAddress(holdScreen({ address, state: make() }))).toBe(false);
    }
  });
});
