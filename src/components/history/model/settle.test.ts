import { describe, expect, it, vi } from "vitest";
import { settleDelete, settleRename } from "./settle";

const board = () => ({ announce: vi.fn(), keepItem: vi.fn(), reload: vi.fn() });
const failed = { status: "failed", message: "falhou", needsSignIn: false } as const;

describe("what the list does after an action", () => {
  it("CA17: a refused action changes nothing and keeps its form or dialog", () => {
    for (const settle of [
      (o: typeof failed, b: ReturnType<typeof board>) => settleRename(o, "a", b),
      (o: typeof failed, b: ReturnType<typeof board>) => settleDelete(o, "a", b, "/history"),
    ]) {
      const port = board();
      expect(settle(failed, port)).toBe(false);
      expect(port.keepItem).toHaveBeenCalledWith("a");
      expect(port.announce).not.toHaveBeenCalled();
      expect(port.reload).not.toHaveBeenCalled();
    }
  });

  it("CA16: a saved name is announced and the item stays", () => {
    const port = board();
    expect(settleRename({ status: "done", message: "ok" }, "a", port)).toBe(true);
    expect(port.keepItem).toHaveBeenCalledWith("a");
    expect(port.announce).toHaveBeenCalledWith("ok");
    expect(port.reload).toHaveBeenCalledWith(null);
  });

  it("CA18: renaming an item that is gone lets it leave the list", () => {
    const port = board();
    expect(settleRename({ status: "gone", message: "sumiu" }, "a", port)).toBe(true);
    expect(port.keepItem).not.toHaveBeenCalled();
    expect(port.reload).toHaveBeenCalledWith(null);
  });

  it.each(["done", "gone"] as const)("CA17: a %s deletion is announced and reloads the right page", (status) => {
    const port = board();
    expect(settleDelete({ status, message: "m" }, "a", port, "/history?page=2")).toBe(true);
    expect(port.keepItem).not.toHaveBeenCalled();
    expect(port.announce).toHaveBeenCalledWith("m");
    expect(port.reload).toHaveBeenCalledWith("/history?page=2");
  });
});
