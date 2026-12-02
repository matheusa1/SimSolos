import { describe, expect, it } from "vitest";
import { INITIAL_LINK_STATE, chooseProperty, removeLink, startLinking, applyLoadResult } from "./property-link";
import { announcementOf, focusAfter, focusedOptionId } from "./property-link-feedback";

const a = { id: "a", name: "A" };
const b = { id: "b", name: "B" };

describe("property link focus", () => {
  it("opening, refreshing or retrying moves focus to the section heading", () => {
    expect(focusAfter("open")).toBe("heading");
  });

  it("choosing, removing or cancelling return focus to the trigger button", () => {
    expect(focusAfter("choose")).toBe("trigger");
    expect(focusAfter("remove")).toBe("trigger");
    expect(focusAfter("cancel")).toBe("trigger");
  });

  it("focuses the selected option, or the first one when none is selected", () => {
    expect(focusedOptionId([a, b], b)).toBe("b");
    expect(focusedOptionId([a, b], null)).toBe("a");
    expect(focusedOptionId([a, b], { id: "gone", name: "x" })).toBe("a");
    expect(focusedOptionId([], null)).toBeNull();
  });
});

describe("property link announcements", () => {
  it("announces nothing at rest", () => {
    expect(announcementOf(INITIAL_LINK_STATE)).toBeNull();
  });

  it("announces loading and the loaded list", () => {
    const loading = startLinking(INITIAL_LINK_STATE, true);
    expect(announcementOf(loading)?.kind).toBe("loading");
    const loaded = applyLoadResult(loading, { ok: true, data: [a] });
    expect(announcementOf(loaded)?.kind).toBe("loaded");
  });

  it("announces the chosen property and the removal", () => {
    const chosen = chooseProperty(INITIAL_LINK_STATE, a);
    expect(announcementOf(chosen)).toEqual({ kind: "chosen", name: "A" });
    expect(announcementOf(removeLink())?.kind).toBe("removed");
  });
});
