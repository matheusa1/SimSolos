import { describe, expect, it } from "vitest";
import type { SavedSampling } from "@/server/sampling/get-sampling";
import { buildSamples } from "./build-samples";
import { restoreSampling } from "./sampling-restore";

const savedSampling = (fileName: string | null): SavedSampling => ({
  id: "s1", fileName, propertyId: null, propertyName: null, createdAt: new Date(), updatedAt: new Date(),
  samples: [{ position: 0, name: "A", status: "incomplete", values: {}, calculated: [], location: null }],
});

describe("sample origin", () => {
  it("marks every imported sample as coming from the CSV", () => {
    const table = { headers: ["clay"], rows: [["30"], ["40"]] };
    expect(buildSamples(table, { delimiter: ";", columns: {} }).map((sample) => sample.origin)).toEqual(["csv", "csv"]);
  });

  it.each([
    ["a.csv", "csv"],
    [null, "manual"],
  ])("restores a sampling with file name %s as %s", (fileName, origin) => {
    expect(restoreSampling(savedSampling(fileName)).state?.samples[0]?.origin).toBe(origin);
  });
});
