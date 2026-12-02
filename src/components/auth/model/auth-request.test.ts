import { describe, expect, expectTypeOf, it } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import type { authClient } from "@/lib/auth-client";
import { AUTH_ERROR_CODES } from "@/lib/auth-rules";
import type { AuthClientPort } from "./auth-client-port";
import { failureOf, sendAuthRequest } from "./auth-request";

const texts = ptBR.auth.failures;

describe("auth requests", () => {
  it("is satisfied by the real browser client", () => {
    expectTypeOf<typeof authClient>().toExtend<AuthClientPort>();
  });

  it("reports no error for a successful response", async () => {
    await expect(sendAuthRequest(async () => ({ data: {}, error: null }))).resolves.toBeNull();
  });

  it("returns the API error of a refused request", async () => {
    const error = { status: 401, code: "X" };
    await expect(sendAuthRequest(async () => ({ data: null, error }))).resolves.toEqual(error);
  });

  it("turns a thrown request into a network error", async () => {
    const error = await sendAuthRequest(() => Promise.reject(new TypeError("fetch failed")));
    expect(failureOf(error!)).toEqual({ status: "failed", message: texts.network });
  });

  it.each([
    ["CA23: a 503 answer", { status: 503, code: AUTH_ERROR_CODES.serviceUnavailable }, texts.unavailable],
    ["CA23: a 503 answer without body", { status: 503 }, texts.unavailable],
    ["a rate limited request", { status: 429, message: "Too many requests" }, texts.rateLimited],
    ["an unknown error, hiding its details", { status: 500, code: "BOOM", message: "pg: refused" }, texts.unknown],
  ])("explains %s", (_, error, message) => {
    expect(failureOf(error)).toEqual({ status: "failed", message });
  });
});
