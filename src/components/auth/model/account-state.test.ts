import { describe, expect, it } from "vitest";
import { INITIAL_ACCOUNT_STATE, nextAccountState, readAccountState } from "./account-state";
import * as sessions from "./testing/session-snapshots";

describe("readAccountState", () => {
  it("is loading while the session is being resolved", () => {
    expect(readAccountState(sessions.loading)).toEqual({ status: "loading" });
  });

  it("names the connected account", () => {
    expect(readAccountState(sessions.registered)).toEqual({ status: "registered", name: "Ana", userId: "u1" });
  });

  it("treats a user without the anonymous flag as an account", () => {
    const snapshot = { ...sessions.registered, data: { user: { id: "u1", name: "Bia" } } };
    expect(readAccountState(snapshot)).toEqual({ status: "registered", name: "Bia", userId: "u1" });
  });

  it.each([
    ["no session", sessions.absent],
    ["an anonymous session", sessions.anonymous],
    ["a session that could not be read", sessions.broken],
  ])("is anonymous with %s", (_label, snapshot) => {
    expect(readAccountState(snapshot)).toEqual({ status: "anonymous" });
  });
});

describe("nextAccountState", () => {
  it("shows loading until the session is first resolved", () => {
    expect(nextAccountState(INITIAL_ACCOUNT_STATE, sessions.loading)).toEqual({ status: "loading" });
  });

  it.each([
    ["anonymous", sessions.absent],
    ["registered", sessions.registered],
  ])("keeps the resolved %s state while the session is refetched", (_label, snapshot) => {
    const resolved = nextAccountState(INITIAL_ACCOUNT_STATE, snapshot);
    expect(nextAccountState(resolved, sessions.loading)).toBe(resolved);
  });

  it("returns the previous state itself when nothing changed", () => {
    const resolved = nextAccountState(INITIAL_ACCOUNT_STATE, sessions.registered);
    expect(nextAccountState(resolved, sessions.registered)).toBe(resolved);
  });

  it("follows a new resolution", () => {
    const connected = nextAccountState(INITIAL_ACCOUNT_STATE, sessions.registered);
    expect(nextAccountState(connected, sessions.absent)).toEqual({ status: "anonymous" });
    const renamed = { ...sessions.registered, data: { user: { id: "u1", name: "Bia" } } };
    expect(nextAccountState(connected, renamed)).toEqual({ status: "registered", name: "Bia", userId: "u1" });
  });
});

describe("switching accounts", () => {
  it("is a new state even with the same name", () => {
    const first = nextAccountState(INITIAL_ACCOUNT_STATE, sessions.registered);
    const other = { ...sessions.registered, data: { user: { id: "u2", name: "Ana", isAnonymous: false } } };
    expect(nextAccountState(first, other)).toEqual({ status: "registered", name: "Ana", userId: "u2" });
  });
});
