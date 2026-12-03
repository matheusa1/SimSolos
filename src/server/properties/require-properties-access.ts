import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/auth/get-session-user";
import { decidePropertiesAccess } from "./page-access";

/**
 * Guard for each protected properties page, such as `/properties/new` (layouts do not re-render on navigation). Redirects visitors to
 * sign-in; returns `available: false` when the session could not be checked.
 */
export async function requirePropertiesAccess(): Promise<{ available: boolean }> {
  const access = decidePropertiesAccess(await getSessionUser());
  if (access.kind === "redirect") redirect(access.to);
  return { available: access.kind === "allow" };
}
