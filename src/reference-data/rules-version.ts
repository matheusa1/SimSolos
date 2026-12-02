/**
 * Version of the agronomic rules (reference data and formulas) saved with each analysis, so a
 * reopened analysis can warn that it was recalculated with updated rules (CA15).
 *
 * A test fingerprints the reference data and fails when it changes without a new version. A change
 * only in a formula (src/agronomy) is not detected: bump this constant by hand.
 */
export const RULES_VERSION = "2026-11-30.1";
