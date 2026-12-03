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
});
