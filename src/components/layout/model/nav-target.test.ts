import { describe, expect, it } from "vitest";
import { opensInNewTab } from "./nav-target";

describe("opensInNewTab", () => {
  it("CA16: opens in a new tab from a page that must be preserved", () => {
    expect(opensInNewTab("/analysis", ["/analysis"])).toBe(true);
  });

  it("CA16: opens in the same tab from any other page", () => {
    expect(opensInNewTab("/simulations", ["/analysis"])).toBe(false);
    expect(opensInNewTab("/properties", ["/analysis"])).toBe(false);
  });

  it("CA16: a link with nothing to preserve stays in the same tab", () => {
    expect(opensInNewTab("/analysis", undefined)).toBe(false);
  });
});
