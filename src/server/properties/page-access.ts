import { AUTH_ROUTES } from "@/lib/auth-routes";
import type { SessionUserResult } from "@/server/auth/session-user";

export type PropertiesAccess =
  | { kind: "allow" }
  | { kind: "redirect"; to: string }
  | { kind: "unavailable" };

/** Only a registered account may see properties (CA01); an unchecked session is not a guest. */
export function decidePropertiesAccess(session: SessionUserResult): PropertiesAccess {
  if (session.status === "registered") return { kind: "allow" };
  if (session.status === "unavailable") return { kind: "unavailable" };
  return { kind: "redirect", to: AUTH_ROUTES.login };
}
