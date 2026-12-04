import { afterEach, describe, expect, it, vi } from "vitest";

const requestHeaders = vi.fn<() => Promise<Headers>>();
const getSession = vi.fn();
const getAuth = vi.fn(() => ({ api: { getSession } }));

vi.mock("next/headers", () => ({ headers: requestHeaders }));
vi.mock("./get-auth", () => ({ getAuth }));

const { getSessionUser } = await import("./get-session-user");

const cookie = "better-auth.session_token=token.signature";

describe("getSessionUser", () => {
  afterEach(() => vi.clearAllMocks());

  it("returns guest for a request without session cookie, without creating the auth instance", async () => {
    requestHeaders.mockResolvedValue(new Headers());
    await expect(getSessionUser()).resolves.toEqual({ status: "guest" });
    expect(getAuth).not.toHaveBeenCalled();
  });

  it("looks the session up with the incoming request headers", async () => {
    const headers = new Headers({ cookie });
    requestHeaders.mockResolvedValue(headers);
    getSession.mockResolvedValue({
      user: { id: "u1", name: "Ana", email: "ana@teste.local", emailVerified: true, isAnonymous: false },
    });
    await expect(getSessionUser()).resolves.toEqual({
      status: "registered",
      user: { id: "u1", name: "Ana", email: "ana@teste.local" },
    });
    expect(getSession).toHaveBeenCalledWith({ headers });
  });

  it("CA23: returns unavailable when auth cannot be created and a session cookie is present", async () => {
    requestHeaders.mockResolvedValue(new Headers({ cookie }));
    getAuth.mockImplementationOnce(() => {
      throw new Error("DATABASE_URL is not set");
    });
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    await expect(getSessionUser()).resolves.toEqual({ status: "unavailable" });
  });
});
