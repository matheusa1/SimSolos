import { describe, expect, it } from "vitest";
import { AUTH_ROUTES } from "@/lib/auth-routes";
import { decidePropertiesAccess } from "./page-access";

describe("decidePropertiesAccess", () => {
  it("CA01: redirects a guest to the sign-in page", () => {
    expect(decidePropertiesAccess({ status: "guest" })).toEqual({ kind: "redirect", to: AUTH_ROUTES.login });
  });

  it("CA01: allows a registered user", () => {
    const user = { id: "u1", name: "Ana", email: "ana@example.com" };
    expect(decidePropertiesAccess({ status: "registered", user })).toEqual({ kind: "allow" });
  });

  it("reports unavailability instead of treating it as a guest", () => {
    expect(decidePropertiesAccess({ status: "unavailable" })).toEqual({ kind: "unavailable" });
  });
});
