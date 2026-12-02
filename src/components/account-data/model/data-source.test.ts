import { describe, expect, it } from "vitest";
import { INITIAL_DATA_SOURCE, nextDataSource, type SourceSession } from "./data-source";

const SETTLED = { error: null, isPending: false };
const session = (user: NonNullable<SourceSession["data"]>["user"]): SourceSession => ({ ...SETTLED, data: { user } });

const ana = session({ id: "u-ana", emailVerified: true, isAnonymous: false });
const bia = session({ id: "u-bia", emailVerified: true, isAnonymous: false });
const anonymous = session({ id: "u-anon", emailVerified: false, isAnonymous: true });
const unverified = session({ id: "u-new", emailVerified: false, isAnonymous: false });
const absent: SourceSession = { ...SETTLED, data: null };
const pending: SourceSession = { ...absent, isPending: true };
const broken: SourceSession = { ...absent, error: new Error("unreachable") };

const resolved = (snapshot: SourceSession) => nextDataSource(INITIAL_DATA_SOURCE, snapshot);

describe("nextDataSource", () => {
  it("is pending until the session is first resolved", () => {
    expect(resolved(pending)).toEqual({ kind: "pending" });
  });

  it("CA19/CA20: uses the account of a confirmed, non-anonymous user", () => {
    expect(resolved(ana)).toEqual({ kind: "account", userId: "u-ana" });
  });

  it.each([
    ["no session", absent],
    ["an anonymous session", anonymous],
    ["an account not confirmed yet (the server treats it as a guest)", unverified],
  ])("CA03: uses this browser with %s", (_label, snapshot) => {
    expect(resolved(snapshot)).toEqual({ kind: "browser", confirmed: true });
  });

  it("CA23: falls back to this browser, unconfirmed, when the session cannot be read and nothing says it is an account", () => {
    expect(resolved(broken)).toEqual({ kind: "browser", confirmed: false });
    expect(nextDataSource(resolved(absent), broken)).toEqual({ kind: "browser", confirmed: false });
  });

  it("CA23: a later readable session settles the doubt", () => {
    const unverified = resolved(broken);
    expect(nextDataSource(unverified, absent)).toEqual({ kind: "browser", confirmed: true });
    expect(nextDataSource(unverified, ana)).toEqual({ kind: "account", userId: "u-ana" });
  });

  it("CA23: keeps the account when a later read of its session fails", () => {
    const account = resolved(ana);
    expect(nextDataSource(account, broken)).toBe(account);
  });

  it("keeps the resolved source while the session is refetched", () => {
    const account = resolved(ana);
    expect(nextDataSource(account, pending)).toBe(account);
  });

  it("returns the previous source itself when nothing changed", () => {
    const account = resolved(ana);
    expect(nextDataSource(account, ana)).toBe(account);
    const browser = resolved(absent);
    expect(nextDataSource(browser, anonymous)).toBe(browser);
  });

  it("CA08: follows a sign-out and a switch to another account", () => {
    const account = resolved(ana);
    expect(nextDataSource(account, absent)).toEqual({ kind: "browser", confirmed: true });
    expect(nextDataSource(account, bia)).toEqual({ kind: "account", userId: "u-bia" });
  });
});
