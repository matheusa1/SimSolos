import { describe, expect, it } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import { submitSignOut } from "./sign-out";
import { disconnects, fakeAuthClient, refuses } from "./testing/fake-auth-client";

const { failures } = ptBR.auth;

describe("sign out", () => {
  it("CA08: ends the session", async () => {
    const client = fakeAuthClient();
    expect(await submitSignOut(client)).toEqual({ status: "signedOut" });
    expect(client.signOut).toHaveBeenCalledOnce();
  });

  it.each([
    ["CA23: unavailability", refuses(503), failures.unavailable],
    ["a network failure", disconnects, failures.network],
  ])("reports %s instead of pretending the session ended", async (_, answer, message) => {
    expect(await submitSignOut(fakeAuthClient(answer))).toEqual({ status: "failed", message });
  });
});
