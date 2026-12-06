import { describe, expect, it } from "vitest";
import { MAX_SAMPLING_NAME } from "@/server/sampling/types";
import { defaultSamplingName } from "./sampling-name";

describe("defaultSamplingName", () => {
  it("CA07: names a CSV sampling after its file", () => {
    expect(defaultSamplingName("talhao-norte.csv")).toBe("talhao-norte.csv");
  });

  it("CA07: gives a manual sampling the generic name", () => {
    expect(defaultSamplingName(null)).toBe("Amostragem");
  });

  it("CA07: a blank file name gets the generic name too", () => {
    expect(defaultSamplingName("   ")).toBe("Amostragem");
  });

  it("CA07: trims the file name and keeps it within the server limit", () => {
    expect(defaultSamplingName(" a.csv ")).toBe("a.csv");
    expect(defaultSamplingName(`${"a".repeat(300)}.csv`)).toHaveLength(MAX_SAMPLING_NAME);
  });
});
