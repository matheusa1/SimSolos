import { describe, expect, it } from "vitest";
import { EMPTY_DRAW } from "@/components/properties/model/draw-state";
import { CLOSED_SQUARE, VALID_VALUES } from "./fixtures";
import { buildPayload } from "./payload";

describe("buildPayload", () => {
  it("CA06: carries the raw texts and the closed polygon", () => {
    const payload = buildPayload(VALID_VALUES, CLOSED_SQUARE);
    expect(payload).toMatchObject({ name: "Sítio Boa Vista", municipality: "Lavras", notes: "Talhão 1" });
    expect(payload.polygon?.type).toBe("Polygon");
    expect(payload.polygon?.coordinates[0]).toHaveLength(5);
  });

  it("CA07: no drawing means a null polygon", () => {
    expect(buildPayload(VALID_VALUES, EMPTY_DRAW).polygon).toBeNull();
  });
});
