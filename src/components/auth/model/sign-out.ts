import type { AuthClientPort } from "./auth-client-port";
import { failureOf, sendAuthRequest, type Failed } from "./auth-request";

export type SignOutOutcome = Failed | { status: "signedOut" };

export async function submitSignOut(client: AuthClientPort): Promise<SignOutOutcome> {
  const error = await sendAuthRequest(() => client.signOut());
  return error ? failureOf(error) : { status: "signedOut" };
}
