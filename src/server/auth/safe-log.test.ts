import { describe, expect, it } from "vitest";
import { describeErrorSafely, sanitizeLogMessage } from "./safe-log";

function failedQuery(): Error {
  const driverError = Object.assign(new Error("connect ECONNREFUSED 127.0.0.1:5432"), { code: "ECONNREFUSED" });
  const error = new Error('Failed query: select * from "session" where "token" = $1\nparams: secret-token', {
    cause: driverError,
  });
  error.name = "DrizzleQueryError";
  return error;
}

describe("describeErrorSafely", () => {
  it("keeps the error names and codes of the whole cause chain", () => {
    expect(describeErrorSafely(failedQuery())).toBe("DrizzleQueryError <- Error(ECONNREFUSED)");
  });

  it("never includes the message, the query nor its parameters", () => {
    const summary = describeErrorSafely(failedQuery());
    expect(summary).not.toContain("secret-token");
    expect(summary).not.toContain("select");
    expect(summary).not.toContain("127.0.0.1");
  });

  it("keeps the public status and code of an API error", () => {
    const apiError = Object.assign(new Error("Failed to get session"), {
      name: "APIError",
      status: "INTERNAL_SERVER_ERROR",
      body: { code: "FAILED_TO_GET_SESSION" },
    });
    expect(describeErrorSafely(apiError)).toBe("APIError(INTERNAL_SERVER_ERROR, FAILED_TO_GET_SESSION)");
  });

  it("drops codes that do not look like identifiers", () => {
    const error = Object.assign(new Error("x"), { code: "user@mail.com" });
    expect(describeErrorSafely(error)).toBe("Error");
  });

  it("describes non-error values only by their type", () => {
    expect(describeErrorSafely({ email: "ana@teste.local" })).toBe("object");
    expect(describeErrorSafely("params: secret")).toBe("string");
  });
});

describe("sanitizeLogMessage", () => {
  it("keeps a static library message", () => {
    expect(sanitizeLogMessage("Failed to create session")).toBe("Failed to create session");
  });

  it("replaces a failed query by a generic message", () => {
    expect(sanitizeLogMessage(failedQuery().message)).toBe("[database query failed]");
  });

  it("redacts e-mails and token-like URL parameters", () => {
    const message = "Invalid callbackURL: http://x/reset?token=abc123&next=/a&user=ana@teste.local";
    const sanitized = sanitizeLogMessage(message);
    expect(sanitized).not.toMatch(/abc123|ana@teste\.local/);
    expect(sanitized).toContain("Invalid callbackURL: http://x/reset?token=[redacted]&next=/a");
  });

  it("treats any message with query parameters as a failed query", () => {
    expect(sanitizeLogMessage("something params: p1")).toBe("[database query failed]");
  });

  it.each([
    "select * from users",
    "INSERT into sessions values",
    "something\nupdate users set name",
    "delete\tfrom accounts",
  ])("recognizes the statement %j on a single line", (message) => {
    expect(sanitizeLogMessage(message)).toBe("[database query failed]");
  });

  it("does not take a verb and a clause on different lines for a query", () => {
    expect(sanitizeLogMessage("could not select\nfrom here")).toBe("could not select");
  });

  it("answers a long line of repeated verbs without backtracking", () => {
    const started = Date.now();
    sanitizeLogMessage(`${"select ".repeat(20000)}x`);
    expect(Date.now() - started).toBeLessThan(500);
  });

  it("redacts an e-mail address and answers a long run without an at-sign quickly", () => {
    expect(sanitizeLogMessage("sent to ana@teste.local now")).toBe("sent to [email] now");
    const started = Date.now();
    sanitizeLogMessage("a".repeat(100000));
    expect(Date.now() - started).toBeLessThan(500);
  });

  it("keeps only the first line", () => {
    expect(sanitizeLogMessage("first\nsecond secret")).toBe("first");
  });

  it("describes a non-string message safely", () => {
    expect(sanitizeLogMessage(failedQuery())).toBe("DrizzleQueryError <- Error(ECONNREFUSED)");
  });
});
