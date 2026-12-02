import { describe, expect, it, vi } from "vitest";
import { AUTH_UNAVAILABLE_CODE, createAuthRouteHandler } from "./route-handler";

const request = () => new Request("http://localhost:3000/api/auth/get-session");
const silentLogger = () => ({ error: vi.fn() });

async function expectCleanUnavailable(response: Response) {
  expect(response.status).toBe(503);
  expect(response.headers.get("cache-control")).toBe("no-store");
  const body = await response.json();
  expect(body).toEqual({ code: AUTH_UNAVAILABLE_CODE, message: expect.any(String) });
  return body;
}

describe("createAuthRouteHandler", () => {
  it("CA23: answers 503 without details when the auth instance cannot be created", async () => {
    const handler = createAuthRouteHandler(() => {
      throw new Error("DATABASE_URL is not set");
    }, silentLogger());
    const body = await expectCleanUnavailable(await handler(request()));
    expect(JSON.stringify(body)).not.toContain("DATABASE_URL");
  });

  it("CA23: answers 503 without details when the handler throws", async () => {
    const handler = createAuthRouteHandler(
      () => async () => Promise.reject(new Error("connect ECONNREFUSED 127.0.0.1:5434")),
      silentLogger(),
    );
    const body = await expectCleanUnavailable(await handler(request()));
    expect(JSON.stringify(body)).not.toContain("ECONNREFUSED");
  });

  it("CA23: replaces an internal server error response by a clean 503", async () => {
    const internal = new Response(JSON.stringify({ message: "relation user does not exist" }), { status: 500 });
    const handler = createAuthRouteHandler(() => async () => internal, silentLogger());
    const body = await expectCleanUnavailable(await handler(request()));
    expect(JSON.stringify(body)).not.toContain("relation");
  });

  it("logs the failure on the server", async () => {
    const logger = silentLogger();
    const handler = createAuthRouteHandler(() => async () => Promise.reject(new Error("boom")), logger);
    await handler(request());
    expect(logger.error).toHaveBeenCalledOnce();
  });

  it("logs only the error name and code, never the failing query nor its parameters", async () => {
    const logger = silentLogger();
    const error = Object.assign(new Error("Failed query: select 1\nparams: secret-token"), { code: "ECONNREFUSED" });
    const handler = createAuthRouteHandler(() => async () => Promise.reject(error), logger);
    await handler(request());
    expect(logger.error).toHaveBeenCalledExactlyOnceWith("[auth] request failed: Error(ECONNREFUSED)");
  });

  it("never logs a token carried in the path", async () => {
    const logger = silentLogger();
    const internal = new Response(null, { status: 500 });
    const handler = createAuthRouteHandler(() => async () => internal, logger);
    await handler(new Request("http://localhost:3000/api/auth/reset-password/secret-token?callbackURL=/x"));
    expect(logger.error).toHaveBeenCalledExactlyOnceWith("[auth] GET /api/auth/reset-password/[token] answered 500");
  });

  it("passes through responses below 500 unchanged", async () => {
    const unauthorized = new Response(JSON.stringify({ code: "INVALID_EMAIL_OR_PASSWORD" }), { status: 401 });
    const handler = createAuthRouteHandler(() => async () => unauthorized, silentLogger());
    expect(await handler(request())).toBe(unauthorized);
  });
});
