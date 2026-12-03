import { describe, expect, it } from "vitest";
import { loadPropertyRing, ringOf } from "./plot-ring";

const polygon = { type: "Polygon", coordinates: [[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]], [[1, 1], [2, 1], [2, 2], [1, 1]]] } as never;

describe("plot ring", () => {
  it("ringOf returns the closed outer ring", () => {
    const ring = ringOf(polygon);
    expect(ring).toHaveLength(5);
    expect(ring[0]).toEqual(ring[4]);
  });

  it("loads the ring of a property", async () => {
    const result = await loadPropertyRing("p1", async () => ({ ok: true, data: polygon }));
    expect(result).toEqual({ ok: true, ring: ringOf(polygon) });
  });

  it("CA15: an error result is failed", async () => {
    expect(await loadPropertyRing("p1", async () => ({ ok: false, reason: "notFound" }))).toEqual({ ok: false });
  });

  it("CA15: a thrown error is failed, never thrown", async () => {
    expect(await loadPropertyRing("p1", async () => Promise.reject(new Error("net")))).toEqual({ ok: false });
  });

  it("a closed ring that is only a line is failed", async () => {
    const line = { type: "Polygon", coordinates: [[[0, 0], [10, 0], [0, 0]]] } as never;
    expect(await loadPropertyRing("p1", async () => ({ ok: true, data: line }))).toEqual({ ok: false });
  });
});
