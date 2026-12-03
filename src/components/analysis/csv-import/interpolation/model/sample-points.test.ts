import { describe, expect, it } from "vitest";
import { makeSample } from "./sample-fixtures";
import { toSamplePoints } from "./sample-points";

describe("toSamplePoints", () => {
  it("parses comma decimals and keeps the sample id and position", () => {
    const [point] = toSamplePoints([makeSample("a", { phosphorus: "12,5" })]);
    expect(point).toMatchObject({ id: "a", lng: -50, lat: -20 });
    expect(point?.values.phosphorus).toBe(12.5);
  });

  it("leaves empty or invalid values undefined", () => {
    const [point] = toSamplePoints([makeSample("a", { phosphorus: "", carbon: "abc" })]);
    expect(point?.values.phosphorus).toBeUndefined();
    expect(point?.values.carbon).toBeUndefined();
  });

  it("converts potassium in mg/dm3 to cmolc/dm3", () => {
    const [point] = toSamplePoints([makeSample("a", { potassium: "78", potassiumUnit: "mg/dm3" })]);
    expect(point?.values.potassium).toBeCloseTo(0.2, 2);
  });

  it("keeps potassium already in cmolc/dm3", () => {
    const [point] = toSamplePoints([makeSample("a", { potassium: "0,3", potassiumUnit: "cmolc/dm3" })]);
    expect(point?.values.potassium).toBe(0.3);
  });

  it("drops samples without a location", () => {
    expect(toSamplePoints([makeSample("a", {}, null), makeSample("b")]).map((p) => p.id)).toEqual(["b"]);
  });

  it("leaves values outside the analysis field bounds undefined, keeping the other elements", () => {
    const [point] = toSamplePoints([
      makeSample("a", { phCaCl2: "20", phosphorus: "-1", clayPercent: "101", carbon: "12" }),
    ]);
    expect(point?.values.phCaCl2).toBeUndefined();
    expect(point?.values.phosphorus).toBeUndefined();
    expect(point?.values.clayPercent).toBeUndefined();
    expect(point?.values.carbon).toBe(12);
  });

  it("accepts the inclusive limits and rejects a zero pH", () => {
    const [limit, zero] = toSamplePoints([
      makeSample("a", { phCaCl2: "14", clayPercent: "100", phosphorus: "0" }),
      makeSample("b", { phCaCl2: "0" }),
    ]);
    expect(limit?.values).toMatchObject({ phCaCl2: 14, clayPercent: 100, phosphorus: 0 });
    expect(zero?.values.phCaCl2).toBeUndefined();
  });
});
