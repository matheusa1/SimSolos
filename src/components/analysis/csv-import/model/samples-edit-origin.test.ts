import { describe, expect, it } from "vitest";
import type { SavedSampling } from "@/server/sampling/get-sampling";
import { buildSamples } from "./build-samples";
import type { SampleOrigin } from "./sample-types";
import { restoreSampling } from "./sampling-restore";

const savedSampling = (fileName: string | null, origin: SampleOrigin): SavedSampling => ({
  id: "s1", name: "S", fileName, propertyId: null, propertyName: null, createdAt: new Date(), updatedAt: new Date(),
  samples: [{ position: 0, clientId: "c1", name: "A", status: "incomplete", origin, values: {}, calculated: [], location: null }],
});

describe("sample origin", () => {
  it("marks every imported sample as coming from the CSV", () => {
    const table = { headers: ["clay"], rows: [["30"], ["40"]] };
    expect(buildSamples(table, { delimiter: ";", columns: {} }).map((sample) => sample.origin)).toEqual(["csv", "csv"]);
  });

  it.each([
    ["a.csv", "manual"],
    [null, "csv"],
    ["a.csv", "csv"],
  ] as const)("CA09: restores the saved origin, not one deduced from the file name (%s, %s)", (fileName, origin) => {
    expect(restoreSampling(savedSampling(fileName, origin)).state?.samples[0]?.origin).toBe(origin);
  });
});
