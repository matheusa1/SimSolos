import { describe, expect, it } from "vitest";
import { historyNoticeFor, nextAudience, readAudience, resultNoticeFor } from "./history-notice-model";

const session = (over: object = {}) => ({ data: null, error: null, isPending: false, isRefetching: false, ...over });

describe("who the history notice is for", () => {
  it("is pending until the session is read", () => {
    expect(readAudience(session({ isPending: true }))).toBe("pending");
  });

  it("treats no session and an anonymous session as a visitor", () => {
    expect(readAudience(session())).toBe("visitor");
    expect(readAudience(session({ data: { user: { name: "Anonymous", isAnonymous: true } } }))).toBe("visitor");
  });

  it("recognizes an account", () => {
    expect(readAudience(session({ data: { user: { name: "Ana", isAnonymous: false } } }))).toBe("registered");
  });

  it("CA23: does not assume a visitor when the session could not be read", () => {
    expect(readAudience(session({ error: new Error("down") }))).toBe("unknown");
  });

  it("keeps the last resolved audience while the session is read again", () => {
    expect(nextAudience("visitor", session({ isPending: true }))).toBe("visitor");
    expect(nextAudience("pending", session())).toBe("visitor");
  });
});

describe("history notice", () => {
  it("has none without a result", () => {
    expect(historyNoticeFor(null, "registered")).toBeNull();
  });

  it.each(["saved", "failed", "skipped"] as const)("shows none while a new submission is pending (%s)", (status) => {
    expect(historyNoticeFor(status, "registered", true)).toBeNull();
  });

  it("CA10: confirms a saved analysis", () => {
    expect(historyNoticeFor("saved", "pending")).toBe("saved");
  });

  it.each(["pending", "visitor", "registered", "unknown"] as const)("CA02: a skipped save invites to an account (%s)", (audience) => {
    expect(historyNoticeFor("skipped", audience)).toBe("account");
  });

  it.each([
    ["registered", "failed"],
    ["unknown", "failed"],
    ["visitor", "account"],
    ["pending", null],
  ] as const)("CA12: a failed save for a %s audience shows %s", (audience, notice) => {
    expect(historyNoticeFor("failed", audience)).toBe(notice);
  });
});

describe("the single notice shown with a result", () => {
  const warning = "Faixas da conta indisponíveis. Não foi salva.";
  const failed = { historyStatus: "failed", overridesWarning: warning } as const;

  it.each(["pending", "visitor", "registered", "unknown"] as const)(
    "CA23: the account bounds warning replaces the history failure (%s)",
    (audience) => {
      expect(resultNoticeFor(failed, audience, false)).toEqual({ kind: "defaultRules", text: warning });
    },
  );

  it("shows none while a new submission is pending, so it is announced again", () => {
    expect(resultNoticeFor(failed, "registered", true)).toBeNull();
  });

  it("follows the history notice without a warning", () => {
    expect(resultNoticeFor({ historyStatus: "failed", overridesWarning: null }, "registered", false)).toEqual({ kind: "failed" });
    expect(resultNoticeFor({ historyStatus: null, overridesWarning: null }, "registered", false)).toBeNull();
  });
});
