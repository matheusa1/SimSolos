import { describe, expect, it } from "vitest";
import { planAfterOutcome } from "./after-outcome";

const navigate = { kind: "navigate", href: "/properties" } as const;
const message = { kind: "message", message: "m", href: "/properties" } as const;

describe("planAfterOutcome", () => {
  it("CA06: created with navigation goes to the list and keeps the form locked", () => {
    expect(planAfterOutcome({ status: "created" }, navigate)).toEqual({ navigateTo: "/properties", release: false });
  });

  it("CA15: created with a return message stays and releases", () => {
    expect(planAfterOutcome({ status: "created" }, message)).toEqual({ release: true });
  });

  it("CA08: a refusal focuses its first field and releases", () => {
    expect(planAfterOutcome({ status: "invalid", messages: { polygon: "x" } }, navigate)).toEqual({ focus: "polygon", release: true });
  });

  it("CA17: a failure releases the form to try again", () => {
    expect(planAfterOutcome({ status: "failed", message: "x" }, navigate)).toEqual({ release: true });
  });
});
