import { describe, expect, it } from "vitest";
import { vertexKeys } from "./vertex-keys";

describe("vertexKeys", () => {
  it("keys each vertex by its coordinates", () => {
    expect(vertexKeys([[-51.5, -24.5], [-51.4, -24.5]])).toEqual(["-51.5,-24.5", "-51.4,-24.5"]);
  });

  it("disambiguates repeated coordinates with their occurrence", () => {
    expect(vertexKeys([[0, 0], [1, 1], [0, 0]])).toEqual(["0,0", "1,1", "0,0#1"]);
  });

  it("keeps earlier keys when a vertex is removed from the end", () => {
    const keys = vertexKeys([[0, 0], [1, 1], [2, 2]]);
    expect(vertexKeys([[0, 0], [1, 1]])).toEqual(keys.slice(0, 2));
  });
});
