import { describe, expect, it, vi } from "vitest";
import { loadPropertiesView } from "../load-properties-view";

vi.mock("@/server/properties/actions", () => ({ listPropertiesAction: vi.fn(async () => ({ ok: true, data: [] })) }));
vi.mock("next/navigation", () => ({ redirect: vi.fn(() => { throw new Error("redirect"); }) }));

describe("loadPropertiesView", () => {
  it("CA17: without access it is unavailable and does not load", async () => {
    const { listPropertiesAction } = await import("@/server/properties/actions");
    expect(await loadPropertiesView(false)).toEqual({ kind: "unavailable" });
    expect(listPropertiesAction).not.toHaveBeenCalled();
  });

  it("CA04: with access it loads the list", async () => {
    expect(await loadPropertiesView(true)).toEqual({ kind: "empty" });
  });
});
