import { describe, expect, it } from "vitest";
import { centerPlacement, markerId, trayItemId } from "./plot-focus";

describe("plot focus helpers", () => {
  it("builds stable element ids", () => {
    expect(trayItemId("a")).toBe("plot-tray-item-a");
    expect(markerId("a")).toBe("plot-marker-a");
  });

  it("places at the center only with a selected plot and a point", () => {
    expect(centerPlacement("a", [1, 2])).toEqual({ id: "a", point: [1, 2] });
    expect(centerPlacement(null, [1, 2])).toBeNull();
    expect(centerPlacement("a", null)).toBeNull();
  });
});
