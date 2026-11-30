import { describe, expect, it, vi } from "vitest";
import type { Database } from "@/server/db/database";
import { AccountError, createAccountRunner } from "./with-account";

const db = {} as Database;
const registered = { status: "registered" as const, user: { id: "u1", name: "Ana", email: "ana@teste.local" } };

function runner(session: () => Promise<unknown>, getDb: () => Database = () => db) {
  const logger = { error: vi.fn() };
  const run = createAccountRunner({ getSessionUser: session as never, getDb, logger });
  return { run, logger };
}

describe("account runner", () => {
  it("CA18: takes the user id from the session and returns the data", async () => {
    const { run } = runner(async () => registered);
    const result = await run(async ({ userId }) => userId);
    expect(result).toEqual({ ok: true, data: "u1" });
  });

  it.each([
    ["guest", "unauthenticated"],
    ["unavailable", "unavailable"],
  ])("does not run the operation for a %s session", async (status, reason) => {
    const operation = vi.fn();
    const { run } = runner(async () => ({ status }));
    expect(await run(operation)).toEqual({ ok: false, reason });
    expect(operation).not.toHaveBeenCalled();
  });

  it.each(["notFound", "invalid"] as const)("returns the expected %s failure", async (reason) => {
    const { run, logger } = runner(async () => registered);
    const result = await run(async () => {
      throw new AccountError(reason);
    });
    expect(result).toEqual({ ok: false, reason });
    expect(logger.error).not.toHaveBeenCalled();
  });

  it("CA23: hides unexpected failures behind unavailable, logging no query data", async () => {
    const { run, logger } = runner(async () => registered, () => {
      throw Object.assign(new Error("secret query ana@teste.local"), { code: "ECONNREFUSED" });
    });
    expect(await run(async () => 1)).toEqual({ ok: false, reason: "unavailable" });
    expect(logger.error).toHaveBeenCalledWith("[account] operation failed: ECONNREFUSED");
  });
});
