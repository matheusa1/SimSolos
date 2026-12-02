import { describe, expect, it } from "vitest";
import { ACCOUNT_LOAD_TIMEOUT_MS, IMPORT_OFFER_LOAD_TIMEOUT_MS, SOURCE_READY_TIMEOUT_MS } from "./timeouts";

describe("account data time limits", () => {
  it("CA23: an interpretation never waits long for the session or the account data", () => {
    expect(SOURCE_READY_TIMEOUT_MS).toBeLessThanOrEqual(6000);
  });

  it("CA23: an account load gives up before an interpretation stops waiting, so it is reported as unavailable", () => {
    expect(ACCOUNT_LOAD_TIMEOUT_MS).toBeLessThan(SOURCE_READY_TIMEOUT_MS);
  });

  it("CA21: the offer load outlasts the server actions queued before it, which run one at a time", () => {
    expect(IMPORT_OFFER_LOAD_TIMEOUT_MS).toBeGreaterThanOrEqual(4 * ACCOUNT_LOAD_TIMEOUT_MS);
  });
});
