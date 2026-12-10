import { describe, expect, it } from "vitest";
import type { RestorableSampling, SamplingPageState } from "./sampling-page-state";
import { handledSamplingId, samplingRequestStep, shownConfirmation, type SamplingScreen } from "./sampling-request";

const restorable = (id: string): RestorableSampling => ({ kind: "restorable", id, name: "S", samples: [], linked: null });
const emptyScreen: SamplingScreen = { handledId: null, openId: null, hasSamples: false, accountReady: true };
const stepType = (request: SamplingPageState, screen: SamplingScreen) => samplingRequestStep(request, screen).type;
const screenWith = (changes: Partial<SamplingScreen>): SamplingScreen => ({ ...emptyScreen, ...changes });

describe("samplingRequestStep", () => {
  it("CA05: restores the asked sampling on an empty screen", () => {
    const request = restorable("a");
    expect(samplingRequestStep(request, emptyScreen)).toEqual({ type: "apply", sampling: request });
  });

  it("CA06: asks before replacing another sampling on the screen", () => {
    const request = restorable("a");
    expect(samplingRequestStep(request, screenWith({ hasSamples: true, openId: "b" }))).toEqual({ type: "confirm", sampling: request });
    expect(stepType(restorable("a"), screenWith({ hasSamples: true }))).toBe("confirm");
  });

  it("CA06: opening the same sampling already open neither asks nor reloads", () => {
    expect(stepType(restorable("a"), screenWith({ hasSamples: true, openId: "a" }))).toBe("ignore");
  });

  it("a later render of an address already handled is not applied again, even after a cancel", () => {
    expect(stepType(restorable("a"), screenWith({ handledId: "a" }))).toBe("ignore");
    expect(stepType(restorable("a"), screenWith({ handledId: "a", hasSamples: true, openId: "b" }))).toBe("ignore");
  });

  it("waits for the account to be known, so the restored sampling keeps saving in place", () => {
    expect(stepType(restorable("a"), screenWith({ accountReady: false }))).toBe("wait");
  });

  it.each([{ kind: "none" }, { kind: "unavailable" }] as const)("CA09: nothing is restored for %j", (request) => {
    expect(stepType(request, screenWith({ hasSamples: true }))).toBe("ignore");
  });
});

describe("shownConfirmation", () => {
  const pending = restorable("a");

  it("keeps the confirmation while the address asks for that sampling", () => {
    expect(shownConfirmation(pending, restorable("a"))).toBe(pending);
  });

  it.each([{ kind: "none" }, { kind: "unavailable" }, restorable("b")] as const)("CA06: hides it once the address turns %j", (request) => {
    expect(shownConfirmation(pending, request)).toBeNull();
  });

  it("shows nothing without a pending sampling", () => {
    expect(shownConfirmation(null, restorable("a"))).toBeNull();
  });
});

describe("handledSamplingId", () => {
  it("remembers the asked id and forgets it once the address asks for none", () => {
    expect(handledSamplingId(restorable("a"))).toBe("a");
    expect(handledSamplingId({ kind: "none" })).toBeNull();
    expect(handledSamplingId({ kind: "unavailable" })).toBeNull();
  });
});
