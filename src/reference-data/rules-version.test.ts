import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { clayBands, interpretationRules, parameters } from ".";
import { RULES_VERSION } from "./rules-version";

/**
 * Pair of the current rules version and the fingerprint of the reference data that changes an
 * interpretation result. Update both together when the data changes on purpose.
 */
const EXPECTED = { rulesVersion: "2026-11-30.1", fingerprint: "d7bed4900f0d13b556a5af623e45dab96d1b6342b36b7c1dc416c58a47b2747e" };

/** Bibliographic and review metadata does not change any result, so it is left out. */
const METADATA_KEYS = new Set(["sourceIds", "methodSourceIds", "needsReview", "reviewNote"]);

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (value === null || typeof value !== "object") return value;
  const entries = Object.entries(value)
    .filter(([key]) => !METADATA_KEYS.has(key))
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return Object.fromEntries(entries.map(([key, item]) => [key, canonical(item)]));
}

function referenceFingerprint(): string {
  const data = canonical({ clayBands, interpretationRules, parameters });
  return createHash("sha256").update(JSON.stringify(data)).digest("hex");
}

describe("RULES_VERSION", () => {
  it("CA15: changes whenever the reference data that affects interpretation changes", () => {
    const actual = { rulesVersion: RULES_VERSION, fingerprint: referenceFingerprint() };
    expect(
      actual,
      "Reference data that affects interpretation results changed: bump RULES_VERSION in " +
        "src/reference-data/rules-version.ts and update EXPECTED (version and fingerprint) in this test.",
    ).toEqual(EXPECTED);
  });

  it("ignores bibliographic metadata when fingerprinting", () => {
    const withSources = canonical({ value: 1, sourceIds: ["raij-1997"], needsReview: true });
    expect(withSources).toEqual({ value: 1 });
  });
});
