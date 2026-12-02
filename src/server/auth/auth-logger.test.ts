import { describe, expect, it, vi } from "vitest";
import { createAuthLogger } from "./auth-logger";

function createSink() {
  return { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() };
}

const queryError = () =>
  Object.assign(new Error("Failed query: select 1\nparams: secret-token"), { code: "ECONNREFUSED" });

describe("createAuthLogger", () => {
  it("writes one safe line with the message and the error summary", () => {
    const sink = createSink();
    createAuthLogger(sink).log!("error", "INTERNAL_SERVER_ERROR", queryError());
    expect(sink.error).toHaveBeenCalledExactlyOnceWith("[auth] INTERNAL_SERVER_ERROR | Error(ECONNREFUSED)");
  });

  it("never forwards raw arguments such as objects with e-mails", () => {
    const sink = createSink();
    createAuthLogger(sink).log!("warn", "User not found", { email: "ana@teste.local" });
    expect(sink.warn).toHaveBeenCalledExactlyOnceWith("[auth] User not found | object");
  });

  it("routes each level to the matching sink method", () => {
    const sink = createSink();
    const logger = createAuthLogger(sink);
    logger.log!("info", "hello");
    logger.log!("debug", "details");
    expect(sink.info).toHaveBeenCalledWith("[auth] hello");
    expect(sink.debug).toHaveBeenCalledWith("[auth] details");
  });

  it("keeps the library level at warn so debug data is not produced", () => {
    expect(createAuthLogger(createSink()).level).toBe("warn");
  });
});
