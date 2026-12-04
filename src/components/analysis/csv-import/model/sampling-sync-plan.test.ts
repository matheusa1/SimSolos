import { describe, expect, it } from "vitest";
import { makeSample, makeState } from "./sampling-fixtures";
import { applySyncStep } from "./sampling-sync-plan";

const state = makeState([makeSample(1)]);

describe("applySyncStep", () => {
  it("CA01: a signed-in user's new import creates a sampling", () => {
    expect(applySyncStep("registered", state, undefined)).toEqual({ type: "start" });
  });

  it("CA06: a restored sampling is adopted instead of saved again", () => {
    expect(applySyncStep("registered", state, "s1")).toEqual({ type: "adopt", id: "s1" });
  });

  it("a visitor never saves nor adopts: the queue is reset", () => {
    expect(applySyncStep("anonymous", state, undefined)).toEqual({ type: "reset" });
    expect(applySyncStep("anonymous", state, "s1")).toEqual({ type: "reset" });
  });

  it("an empty sampling resets the queue", () => {
    expect(applySyncStep("registered", null, "s1")).toEqual({ type: "reset" });
  });

  it("CA01: an import made while the account is loading is held, not lost", () => {
    expect(applySyncStep("loading", state, undefined)).toEqual({ type: "hold" });
    expect(applySyncStep("loading", state, "s1")).toEqual({ type: "reset" });
    expect(applySyncStep("loading", null, undefined)).toEqual({ type: "reset" });
  });
});
