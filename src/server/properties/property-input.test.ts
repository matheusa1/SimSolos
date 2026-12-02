import { describe, expect, it } from "vitest";
import { parsePropertyInput } from "./property-input";

type Position = [number, number];

/** Closes a ring by repeating its first position at the end. */
function ring(...positions: Position[]): Position[] {
  return [...positions, ...positions.slice(0, 1)];
}

const square = ring([-50, -25], [-49.99, -25], [-49.99, -24.99], [-50, -24.99]);
const validPolygon = { type: "Polygon", coordinates: [square] };

function input(overrides: Record<string, unknown> = {}) {
  return { name: "Sítio Boa Vista", municipality: "Ponta Grossa", notes: "Talhão 1", polygon: validPolygon, ...overrides };
}

function errorsOf(raw: unknown) {
  const result = parsePropertyInput(raw);
  if (result.ok) throw new Error("expected the input to be rejected");
  return result.fieldErrors;
}

function polygonErrors(coordinates: unknown, type: unknown = "Polygon") {
  return errorsOf(input({ polygon: { type, coordinates } })).polygon;
}

describe("parsePropertyInput", () => {
  it("should return the normalized data for a valid input", () => {
    expect(parsePropertyInput(input({ name: "  Sítio Boa Vista  " }))).toEqual({
      ok: true,
      data: { name: "Sítio Boa Vista", municipality: "Ponta Grossa", notes: "Talhão 1", polygon: validPolygon },
    });
  });

  it("should reject a non-object input under the root key", () => {
    expect(errorsOf(null)).toEqual({ "": ["input.invalid"] });
    expect(errorsOf("x")).toEqual({ "": ["input.invalid"] });
  });

  it("should report every invalid field at once", () => {
    expect(errorsOf({ name: " ", notes: "a".repeat(2001) })).toEqual({
      name: ["name.required"],
      notes: ["notes.tooLong"],
      polygon: ["polygon.required"],
    });
  });
});

describe("parsePropertyInput: name", () => {
  it("CA08: should reject an empty name", () => {
    expect(errorsOf(input({ name: "" })).name).toEqual(["name.required"]);
  });

  it("CA08/CA09: should reject a whitespace-only name", () => {
    expect(errorsOf(input({ name: "   \t\n" })).name).toEqual(["name.required"]);
  });

  it("should reject a missing name", () => {
    expect(errorsOf(input({ name: undefined })).name).toEqual(["name.required"]);
  });

  it("should reject a non-string name", () => {
    expect(errorsOf(input({ name: 42 })).name).toEqual(["name.invalid"]);
  });

  it("should accept a name with exactly 120 characters after trimming", () => {
    const result = parsePropertyInput(input({ name: ` ${"a".repeat(120)} ` }));
    expect(result.ok && result.data.name).toBe("a".repeat(120));
  });

  it("CA08: should reject a name longer than 120 characters", () => {
    expect(errorsOf(input({ name: "a".repeat(121) })).name).toEqual(["name.tooLong"]);
  });

  it("should count characters, not UTF-16 code units", () => {
    expect(parsePropertyInput(input({ name: "🌱".repeat(120) })).ok).toBe(true);
  });
});

describe("parsePropertyInput: optional texts", () => {
  it.each(["municipality", "notes"])("should turn a blank or missing %s into null", (field) => {
    for (const value of [undefined, null, "", "   "]) {
      const result = parsePropertyInput(input({ [field]: value }));
      expect(result.ok && result.data[field as "notes"]).toBeNull();
    }
  });

  it("should trim the optional texts", () => {
    const result = parsePropertyInput(input({ municipality: "  Castro ", notes: "\n obs \n" }));
    expect(result.ok && [result.data.municipality, result.data.notes]).toEqual(["Castro", "obs"]);
  });

  it("CA08: should reject a municipality longer than 120 characters", () => {
    expect(parsePropertyInput(input({ municipality: "m".repeat(120) })).ok).toBe(true);
    expect(errorsOf(input({ municipality: "m".repeat(121) })).municipality).toEqual(["municipality.tooLong"]);
  });

  it("CA08: should reject notes longer than 2000 characters", () => {
    expect(parsePropertyInput(input({ notes: "n".repeat(2000) })).ok).toBe(true);
    expect(errorsOf(input({ notes: "n".repeat(2001) })).notes).toEqual(["notes.tooLong"]);
  });

  it("should reject non-string optional texts", () => {
    const errors = errorsOf(input({ municipality: 1, notes: {} }));
    expect([errors.municipality, errors.notes]).toEqual([["municipality.invalid"], ["notes.invalid"]]);
  });
});

describe("parsePropertyInput: polygon structure", () => {
  it("CA07: should reject a missing polygon", () => {
    expect(errorsOf(input({ polygon: undefined })).polygon).toEqual(["polygon.required"]);
    expect(errorsOf(input({ polygon: null })).polygon).toEqual(["polygon.required"]);
  });

  it("should reject a geometry that is not a Polygon", () => {
    expect(polygonErrors([square], "MultiPolygon")).toEqual(["polygon.invalid"]);
    expect(errorsOf(input({ polygon: { coordinates: [square] } })).polygon).toEqual(["polygon.invalid"]);
    expect(errorsOf(input({ polygon: "POLYGON((0 0))" })).polygon).toEqual(["polygon.invalid"]);
  });

  it("should reject a polygon without rings or with malformed coordinates", () => {
    const malformed = [undefined, [], "x", ["x"], [[1, 2]], [[[1, 2, 3], [1, 2], [2, 2], [1, 2, 3]]], [[[1], [1], [2], [1]]]];
    for (const coordinates of malformed) {
      expect(polygonErrors(coordinates)).toEqual(["polygon.invalid"]);
    }
  });

  it("should reject a polygon with holes", () => {
    const hole = ring([-49.998, -24.998], [-49.995, -24.998], [-49.995, -24.995]);
    expect(polygonErrors([square, hole])).toEqual(["polygon.invalid"]);
  });

  it("CA09: should reject non-numeric or non-finite coordinates", () => {
    for (const bad of ["-50", null, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(polygonErrors([ring([bad as number, -25], [-49.99, -25], [-49.99, -24.99])])).toEqual(["polygon.invalid"]);
    }
  });

  it("should accept positions exactly on the world bounds", () => {
    const edges = ring([-180, -90], [180, -90], [180, 90], [-180, 90]);
    expect(parsePropertyInput(input({ polygon: { type: "Polygon", coordinates: [edges] } })).ok).toBe(true);
  });

  it("CA09: should reject a longitude outside [-180, 180]", () => {
    expect(polygonErrors([ring([-180.0001, -25], [-49.99, -25], [-49.99, -24.99])])).toEqual(["polygon.outOfRange"]);
    expect(polygonErrors([ring([-50, -25], [181, -25], [-49.99, -24.99])])).toEqual(["polygon.outOfRange"]);
  });

  it("CA09: should reject a latitude outside [-90, 90]", () => {
    expect(polygonErrors([ring([-50, -90.5], [-49.99, -25], [-49.99, -24.99])])).toEqual(["polygon.outOfRange"]);
    expect(polygonErrors([ring([-50, -25], [-49.99, 91], [-49.99, -24.99])])).toEqual(["polygon.outOfRange"]);
  });

  it("CA07: should reject a ring with fewer than 3 distinct vertices", () => {
    expect(polygonErrors([ring([-50, -25], [-49.99, -25])])).toEqual(["polygon.tooFewVertices"]);
    expect(polygonErrors([[[-50, -25]]])).toEqual(["polygon.tooFewVertices"]);
  });

  it("should reject a ring that is not closed", () => {
    expect(polygonErrors([square.slice(0, -1)])).toEqual(["polygon.notClosed"]);
  });

  it("should accept a triangle (3 vertices plus the closing position)", () => {
    const triangle = ring([-50, -25], [-49.99, -25], [-49.995, -24.99]);
    expect(parsePropertyInput(input({ polygon: { type: "Polygon", coordinates: [triangle] } })).ok).toBe(true);
  });

  it("CA07: should count distinct vertices, not positions", () => {
    expect(polygonErrors([[[-50, -25], [-49.99, -25], [-49.99, -25], [-50, -25]]])).toEqual(["polygon.tooFewVertices"]);
  });

  it("should keep only type and coordinates from the raw geometry", () => {
    const result = parsePropertyInput(input({ polygon: { ...validPolygon, bbox: [0, 0, 1, 1], extra: true } }));
    expect(result.ok && result.data.polygon).toEqual(validPolygon);
  });
});

function accepts(coordinates: Position[][]) {
  return parsePropertyInput(input({ polygon: { type: "Polygon", coordinates } })).ok;
}

describe("parsePropertyInput: polygon geometry", () => {
  it("should reject consecutive repeated vertices", () => {
    expect(polygonErrors([ring([0, 0], [0, 0], [2, 0], [2, 2], [0, 2])])).toEqual(["polygon.degenerate"]);
    expect(polygonErrors([ring([0, 0], [2, 0], [2, 2], [0, 2], [0, 2])])).toEqual(["polygon.degenerate"]);
  });

  it("should reject a collinear (zero-area) ring", () => {
    expect(polygonErrors([ring([0, 0], [1, 0], [2, 0])])).toEqual(["polygon.degenerate"]);
    expect(polygonErrors([ring([0, 0], [1, 1], [2, 2], [3, 3])])).toEqual(["polygon.degenerate"]);
  });

  it("CA07: should reject a figure-eight ring whose edges cross", () => {
    expect(polygonErrors([ring([0, 0], [2, 2], [2, 0], [0, 2])])).toEqual(["polygon.selfIntersecting"]);
  });

  it("CA07: should reject a crossing in a larger real-world ring", () => {
    const bowtie = ring([-50, -25], [-49.99, -24.99], [-49.99, -25], [-49.995, -24.98], [-50, -24.99]);
    expect(polygonErrors([bowtie])).toEqual(["polygon.selfIntersecting"]);
  });

  it("should reject a vertex touching a non-adjacent edge", () => {
    expect(polygonErrors([ring([0, 0], [4, 0], [4, 4], [2, 0], [0, 4])])).toEqual(["polygon.selfIntersecting"]);
  });

  it("should reject two loops sharing a non-consecutive vertex", () => {
    expect(polygonErrors([ring([0, 0], [2, 0], [1, 1], [2, 2], [0, 2], [1, 1])])).toEqual(["polygon.selfIntersecting"]);
  });

  it("should reject a spike that folds back over its own edge", () => {
    expect(polygonErrors([ring([0, 0], [3, 0], [3, 2], [3, 1], [0, 2])])).toEqual(["polygon.selfIntersecting"]);
  });

  it("should reject collinear non-adjacent edges that overlap", () => {
    expect(polygonErrors([ring([0, 0], [4, 0], [4, 2], [3, 0], [1, 0], [0, 2])])).toEqual(["polygon.selfIntersecting"]);
  });

  it("should accept a concave (arrowhead) polygon", () => {
    expect(accepts([ring([0, 0], [4, 0], [4, 4], [2, 1], [0, 4])])).toBe(true);
  });

  it("should accept a concave U-shaped polygon", () => {
    expect(accepts([ring([0, 0], [3, 0], [3, 3], [2, 3], [2, 1], [1, 1], [1, 3], [0, 3])])).toBe(true);
  });

  it("should accept clockwise rings and collinear vertices along an edge", () => {
    expect(accepts([ring([0, 0], [0, 2], [2, 2], [2, 0])])).toBe(true);
    expect(accepts([ring([0, 0], [1, 0], [2, 0], [2, 2], [0, 2])])).toBe(true);
  });

  it("should accept a very small real-world parcel", () => {
    expect(accepts([ring([-50, -25], [-49.9999, -25], [-49.9999, -24.9999], [-50, -24.9999])])).toBe(true);
  });
});
