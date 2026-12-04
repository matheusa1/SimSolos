import { AUTH_ROUTES } from "@/lib/auth-routes";
import type { SessionUserResult } from "@/server/auth/session-user";

export type PropertiesAccess =
  | { kind: "allow" }
  | { kind: "redirect"; to: string }
  | { kind: "unavailable" };

/**
 * Access to account properties: `/properties/new` redirects a guest to sign-in, while the public
 * `/properties` screen shows the visitor view instead (CA12). An unchecked session is not a guest.
 */
export function decidePropertiesAccess(session: SessionUserResult): PropertiesAccess {
  if (session.status === "registered") return { kind: "allow" };
  if (session.status === "unavailable") return { kind: "unavailable" };
  return { kind: "redirect", to: AUTH_ROUTES.login };
}
