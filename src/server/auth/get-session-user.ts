import { headers } from "next/headers";
import { getAuth } from "./get-auth";
import { createSessionUserReader, type SessionUserResult } from "./session-user";

const readSessionUser = createSessionUserReader(() => (requestHeaders) =>
  getAuth().api.getSession({ headers: requestHeaders }),
);

/**
 * Identity of the current request, for Server Components and Server Functions. Only a
 * `registered` result may read or write account data; its `user.id` is the owner for queries.
 */
export async function getSessionUser(): Promise<SessionUserResult> {
  return readSessionUser(await headers());
}
