import { describe, expect, it, vi } from "vitest";
import { createLinkLoader } from "./property-link-loader";

const ok = { ok: true, data: [] } as const;
const deferred = () => {
  let resolve!: (value: typeof ok) => void;
  const promise = new Promise<typeof ok>((r) => (resolve = r));
  return { promise, resolve };
};

describe("link loader", () => {
  it("CA12: a visitor never calls the list", async () => {
    const list = vi.fn();
    const loader = createLinkLoader({ list, onResult: vi.fn() });
    await loader.load(false);
    expect(list).not.toHaveBeenCalled();
  });

  it("delivers the result for a signed-in user", async () => {
    const onResult = vi.fn();
    await createLinkLoader({ list: async () => ok, onResult }).load(true);
    expect(onResult).toHaveBeenCalledWith(ok);
  });

  it("CA17: a thrown error becomes an unavailable result", async () => {
    const onResult = vi.fn();
    await createLinkLoader({ list: async () => Promise.reject(new Error("x")), onResult }).load(true);
    expect(onResult).toHaveBeenCalledWith({ ok: false, reason: "unavailable" });
  });

  it("drops the old answer after a newer load", async () => {
    const first = deferred();
    const onResult = vi.fn();
    const list = vi.fn().mockReturnValueOnce(first.promise).mockResolvedValueOnce({ ok: false, reason: "unavailable" });
    const loader = createLinkLoader({ list, onResult });
    const older = loader.load(true);
    await loader.load(true);
    first.resolve(ok);
    await older;
    expect(onResult).toHaveBeenCalledTimes(1);
    expect(onResult).toHaveBeenCalledWith({ ok: false, reason: "unavailable" });
  });

  it("drops the answer after cancel (choose or close)", async () => {
    const pending = deferred();
    const onResult = vi.fn();
    const loader = createLinkLoader({ list: () => pending.promise, onResult });
    const running = loader.load(true);
    loader.cancel();
    pending.resolve(ok);
    await running;
    expect(onResult).not.toHaveBeenCalled();
  });
});
