import { describe, expect, it } from "vitest";
import { initialAnalysisValues, type AnalysisFormValues } from "../../analysis-form-model";
import { averageSamples } from "./samples-average";
import type { Sample, SampleStatus } from "./sample-types";

const BASE: Partial<AnalysisFormValues> = {
  clayPercent: "30", phosphorus: "5", carbon: "12", phCaCl2: "5", aluminum: "0,1",
  potentialAcidity: "4", calcium: "2", magnesium: "1", potassium: "0,2",
};

function sample(id: string, values: Partial<AnalysisFormValues> = {}, status: SampleStatus = "ok"): Sample {
  return { id, name: id, values: { ...initialAnalysisValues(), ...BASE, ...values }, origin: "csv", calculated: [], status, location: null };
}

function field(name: keyof AnalysisFormValues, texts: string[]): Sample[] {
  return texts.map((text, index) => sample(`s${index}`, { [name]: text }));
}

describe("averageSamples", () => {
  it("averages clay over eight samples", () => {
    const samples = field("clayPercent", ["62", "55", "38", "24", "12", "45", "70", "30"]);
    expect(averageSamples(samples, "60").values.clayPercent).toBe("42");
  });

  it("averages phosphorus with comma decimals", () => {
    const samples = field("phosphorus", ["5", "7,2", "12,5", "9,1", "15,3", "3,4", "6", "18,7"]);
    expect(averageSamples(samples, "60").values.phosphorus).toBe("9,65");
  });

  it("CA05: only ok samples enter and the rest are counted as ignored", () => {
    const samples = [
      ...field("clayPercent", ["45", "38", "28"]),
      sample("p1", { clayPercent: "99" }, "incomplete"),
      sample("p2", { clayPercent: "99" }, "incomplete"),
      sample("e1", { clayPercent: "99" }, "error"),
      sample("e2", { clayPercent: "99" }, "error"),
    ];
    const result = averageSamples(samples, "60");
    expect(result).toMatchObject({ available: true, used: 3, ignored: 4, total: 7 });
    expect(result.values.clayPercent).toBe("37");
  });

  it("CA05: without ok samples it is unavailable and returns initial values with the target", () => {
    const result = averageSamples([sample("a", {}, "error")], "75");
    expect(result).toMatchObject({ available: false, used: 0, ignored: 1, total: 1 });
    expect(result.values).toEqual({ ...initialAnalysisValues(), targetBaseSaturation: "75" });
  });

  it("averages sand and silt only among samples that have them", () => {
    const samples = [sample("a", { sandPercent: "20" }), sample("b"), sample("c", { sandPercent: "40" })];
    expect(averageSamples(samples, "60").values.sandPercent).toBe("30");
  });

  it("leaves sand and silt empty when no sample has them", () => {
    const values = averageSamples([sample("a"), sample("b")], "60").values;
    expect([values.sandPercent, values.siltPercent]).toEqual(["", ""]);
  });

  it("uses the potassium unit of the first used sample", () => {
    const samples = [
      sample("a", { potassiumUnit: "cmolc/dm3" }, "error"),
      sample("b", { potassiumUnit: "mg/dm3" }),
      sample("c", { potassiumUnit: "cmolc/dm3" }),
    ];
    expect(averageSamples(samples, "60").values.potassiumUnit).toBe("mg/dm3");
  });

  it("CA04: applies the current target base saturation", () => {
    expect(averageSamples([sample("a", { targetBaseSaturation: "50" })], "70").values.targetBaseSaturation).toBe("70");
  });

  it("CA03: does not round the average to four decimals", () => {
    expect(averageSamples(field("aluminum", ["1", "0", "0"]), "60").values.aluminum).toBe("0,3333333333");
  });

  it("does not change the original samples", () => {
    const samples = field("clayPercent", ["10", "20"]);
    const copy = structuredClone(samples);
    averageSamples(samples, "60");
    expect(samples).toEqual(copy);
  });
});
