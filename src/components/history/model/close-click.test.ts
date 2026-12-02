import { describe, expect, it } from "vitest";
import { shouldCloseOnClick, type ClickInfo } from "./close-click";

const plain: ClickInfo = { button: 0, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, defaultPrevented: false };

describe("shouldCloseOnClick", () => {
  it("closes on a plain primary click", () => {
    expect(shouldCloseOnClick(plain)).toBe(true);
  });

  it.each([
    ["middle button", { button: 1 }],
    ["ctrl", { ctrlKey: true }],
    ["meta", { metaKey: true }],
    ["shift", { shiftKey: true }],
    ["alt", { altKey: true }],
    ["default prevented", { defaultPrevented: true }],
  ])("keeps it open on %s", (_name, change) => {
    expect(shouldCloseOnClick({ ...plain, ...change })).toBe(false);
  });
});
