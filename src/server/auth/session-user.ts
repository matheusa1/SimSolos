import { getSessionCookie } from "better-auth/cookies";
import { describeErrorSafely } from "./safe-log";

export type SessionUser = { id: string; name: string; email: string };

/**
 * - `registered`: a confirmed, non-anonymous account; the only kind that gets server persistence.
 * - `guest`: no session, an anonymous session, or a session that is no longer valid.
 * - `unavailable`: a session cookie is present but it could not be checked (database down or
 *   auth not configured), so the caller must report unavailability instead of acting as a guest.
 */
export type SessionUserResult =
  | { status: "registered"; user: SessionUser }
  | { status: "guest" }
  | { status: "unavailable" };

type SessionRecordUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  isAnonymous?: boolean | null;
};

export type SessionLookup = (headers: Headers) => Promise<{ user: SessionRecordUser } | null>;

export type SessionUserReader = (headers: Headers) => Promise<SessionUserResult>;

const GUEST: SessionUserResult = { status: "guest" };

function toResult(user: SessionRecordUser | undefined): SessionUserResult {
  if (!user || user.isAnonymous || !user.emailVerified) return GUEST;
  return { status: "registered", user: { id: user.id, name: user.name, email: user.email } };
}

export function createSessionUserReader(
  resolveLookup: () => SessionLookup,
  logger: Pick<Console, "error"> = console,
): SessionUserReader {
  return async (headers) => {
    if (!getSessionCookie(headers)) return GUEST;
    try {
      const session = await resolveLookup()(headers);
      return toResult(session?.user);
    } catch (error) {
      logger.error(`[auth] session lookup failed: ${describeErrorSafely(error)}`);
      return { status: "unavailable" };
    }
  };
}
