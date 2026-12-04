import { describe, expect, it } from "vitest";
import type { ResourceSnapshot } from "@/components/account-data/model/account-resource";
import type { InterpretationOverrides } from "@/reference-data";
import { isSourceReady, preparedOverrides } from "./prepared-overrides";

const BROWSER: InterpretationOverrides = { "ph-cacl2": [4.5, 5, 5.5, 6] };
const ACCOUNT: InterpretationOverrides = { potassium: [0.05, 0.12, 0.21, 0.45] };
const account = { kind: "account", userId: "u1" } as const;

const snapshot = (changes: Partial<ResourceSnapshot<InterpretationOverrides>>): ResourceSnapshot<InterpretationOverrides> => ({
  userId: "u1",
  status: "ready",
  data: ACCOUNT,
  loading: false,
  ...changes,
});
const IDLE = snapshot({ userId: null, status: "idle", data: null });

describe("preparedOverrides", () => {
  it("CA03: an anonymous visitor interprets with this browser's bounds and the history rules", () => {
    expect(preparedOverrides({ kind: "browser", confirmed: true }, BROWSER, IDLE)).toEqual({
      overrides: BROWSER,
      skipHistory: false,
      warning: null,
      expectedUserId: null,
    });
  });

  it("CA23: an unreadable session uses this browser's bounds, warns and never saves the interpretation", () => {
    expect(preparedOverrides({ kind: "browser", confirmed: false }, BROWSER, IDLE)).toEqual({
      overrides: BROWSER,
      skipHistory: true,
      warning: "sessionUnknown",
      expectedUserId: null,
    });
  });

  it("CA23: a session still unresolved after the wait is treated as unreadable", () => {
    expect(preparedOverrides({ kind: "pending" }, BROWSER, IDLE)).toMatchObject({
      overrides: BROWSER,
      skipHistory: true,
      warning: "sessionUnknown",
    });
  });

  it("CA20: an account interprets with its own bounds, never the browser's, and is saved only for that account", () => {
    expect(preparedOverrides(account, BROWSER, snapshot({}))).toEqual({
      overrides: ACCOUNT,
      skipHistory: false,
      warning: null,
      expectedUserId: "u1",
    });
  });

  it("CA20: data already loaded counts even while it is being refreshed", () => {
    expect(preparedOverrides(account, BROWSER, snapshot({ loading: true }))).toMatchObject({ overrides: ACCOUNT, skipHistory: false });
  });

  it.each([
    ["failed to load", snapshot({ status: "failed", data: null })],
    ["still loading after the wait", snapshot({ status: "loading", data: null, loading: true })],
    ["loaded for another account", snapshot({ userId: "u2" })],
  ])("CA23: an account whose bounds %s uses the default rules, warns and does not save", (_label, accountSnapshot) => {
    expect(preparedOverrides(account, BROWSER, accountSnapshot)).toEqual({
      overrides: {},
      skipHistory: true,
      warning: "accountUnavailable",
      expectedUserId: "u1",
    });
  });
});

describe("isSourceReady", () => {
  it("waits while the session is unresolved", () => {
    expect(isSourceReady({ kind: "pending" }, IDLE)).toBe(false);
  });

  it("does not wait for this browser", () => {
    expect(isSourceReady({ kind: "browser", confirmed: true }, IDLE)).toBe(true);
  });

  it("waits while the account bounds are loading, also during a refresh", () => {
    expect(isSourceReady(account, snapshot({ status: "loading", data: null, loading: true }))).toBe(false);
    expect(isSourceReady(account, snapshot({ loading: true }))).toBe(false);
    expect(isSourceReady(account, snapshot({ userId: "u0" }))).toBe(false);
  });

  it("is ready once the account bounds are settled, loaded or failed", () => {
    expect(isSourceReady(account, snapshot({}))).toBe(true);
    expect(isSourceReady(account, snapshot({ status: "failed", data: null }))).toBe(true);
  });
});
