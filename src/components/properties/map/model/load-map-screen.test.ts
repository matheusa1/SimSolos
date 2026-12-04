import { redirect } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getSessionUser } from "@/server/auth/get-session-user";
import { listPropertyMapItemsAction } from "@/server/properties/actions";
import { loadMapScreen } from "../load-map-screen";

vi.mock("@/server/auth/get-session-user", () => ({ getSessionUser: vi.fn() }));
vi.mock("@/server/properties/actions", () => ({ listPropertyMapItemsAction: vi.fn(async () => ({ ok: true, data: [] })) }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

const user = { id: "u1", name: "Ana", email: "ana@example.com" };

describe("loadMapScreen", () => {
  beforeEach(() => vi.clearAllMocks());

  it("CA12: a visitor stays on the screen and nothing is loaded", async () => {
    vi.mocked(getSessionUser).mockResolvedValue({ status: "guest" });
    expect(await loadMapScreen()).toEqual({ kind: "visitor" });
    expect(redirect).not.toHaveBeenCalled();
    expect(listPropertyMapItemsAction).not.toHaveBeenCalled();
  });

  it("CA14: an unchecked session is unavailable and nothing is loaded", async () => {
    vi.mocked(getSessionUser).mockResolvedValue({ status: "unavailable" });
    expect(await loadMapScreen()).toEqual({ kind: "unavailable" });
    expect(listPropertyMapItemsAction).not.toHaveBeenCalled();
  });

  it("CA11: a registered user loads the list", async () => {
    vi.mocked(getSessionUser).mockResolvedValue({ status: "registered", user });
    expect(await loadMapScreen()).toEqual({ kind: "empty" });
  });
});
