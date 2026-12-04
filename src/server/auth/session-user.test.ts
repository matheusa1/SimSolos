import { describe, expect, it, vi } from "vitest";
import { createSessionUserReader, type SessionLookup } from "./session-user";

const withSessionCookie = () => new Headers({ cookie: "better-auth.session_token=token.signature" });
const withSecureSessionCookie = () => new Headers({ cookie: "__Secure-better-auth.session_token=token.signature" });

const registered = { id: "u1", name: "Ana", email: "ana@teste.local", emailVerified: true, isAnonymous: false };

function readerReturning(user: typeof registered | null) {
  const lookup: SessionLookup = vi.fn(async () => (user ? { user } : null));
  return { lookup, read: createSessionUserReader(() => lookup) };
}

describe("createSessionUserReader", () => {
  it("treats a request without session cookie as guest without touching the database", async () => {
    const resolve = vi.fn(() => {
      throw new Error("must not be called");
    });
    const read = createSessionUserReader(resolve);
    await expect(read(new Headers())).resolves.toEqual({ status: "guest" });
    expect(resolve).not.toHaveBeenCalled();
  });

  it("returns the registered user with only id, name and email", async () => {
    const { read } = readerReturning(registered);
    await expect(read(withSessionCookie())).resolves.toEqual({
      status: "registered",
      user: { id: "u1", name: "Ana", email: "ana@teste.local" },
    });
  });

  it("recognizes the secure (HTTPS) session cookie", async () => {
    const { read } = readerReturning(registered);
    await expect(read(withSecureSessionCookie())).resolves.toMatchObject({ status: "registered" });
  });

  it("CA02: treats an anonymous session as guest", async () => {
    const { read } = readerReturning({ ...registered, isAnonymous: true });
    await expect(read(withSessionCookie())).resolves.toEqual({ status: "guest" });
  });

  it("treats a session of an unverified e-mail as guest", async () => {
    const { read } = readerReturning({ ...registered, emailVerified: false });
    await expect(read(withSessionCookie())).resolves.toEqual({ status: "guest" });
  });

  it("treats an expired or revoked session cookie as guest", async () => {
    const { read } = readerReturning(null);
    await expect(read(withSessionCookie())).resolves.toEqual({ status: "guest" });
  });

  it("CA23: reports unavailable when the database is down and a session cookie is present", async () => {
    const lookup: SessionLookup = async () => Promise.reject(new Error("ECONNREFUSED"));
    const read = createSessionUserReader(() => lookup, { error: vi.fn() });
    await expect(read(withSessionCookie())).resolves.toEqual({ status: "unavailable" });
  });

  it("CA23: reports unavailable when auth is not configured and a session cookie is present", async () => {
    const read = createSessionUserReader(
      () => {
        throw new Error("DATABASE_URL is not set");
      },
      { error: vi.fn() },
    );
    await expect(read(withSessionCookie())).resolves.toEqual({ status: "unavailable" });
  });

  it("logs the error name and codes but never the message with the query parameters", async () => {
    const error = Object.assign(new Error("Failed query\nparams: token"), { code: "ECONNREFUSED" });
    const logger = { error: vi.fn() };
    const read = createSessionUserReader(() => async () => Promise.reject(error), logger);
    await read(withSessionCookie());
    expect(logger.error).toHaveBeenCalledExactlyOnceWith("[auth] session lookup failed: Error(ECONNREFUSED)");
  });
});
