import { createTestDatabase, type TestDatabase } from "@/server/db/testing/test-database";
import type { LinkEmailData } from "@/server/email";
import type { EmailSender } from "@/server/email/sender";
import { createAuth } from "../create-auth";
import { createAuthRouteHandler } from "../route-handler";
import { createSessionUserReader } from "../session-user";

export const BASE_URL = "http://localhost:3000";
const TEST_SECRET = "test-secret-with-enough-entropy-0123456789-abcdef";

export type SentEmail = LinkEmailData & { kind: "accountConfirmation" | "passwordReset" };

/**
 * Records every e-mail when it is handed to the sender and keeps the delivery pending forever,
 * so any request that waited for the delivery would hang (timing-based account enumeration).
 */
function createPendingOutbox() {
  const sent: SentEmail[] = [];
  const record = (kind: SentEmail["kind"]) => (data: LinkEmailData) => {
    sent.push({ kind, ...data });
    return new Promise<void>(() => {});
  };
  const sender: EmailSender = {
    sendAccountConfirmationEmail: record("accountConfirmation"),
    sendPasswordResetEmail: record("passwordReset"),
  };
  return { sent, sender };
}

export type AuthHarness = Awaited<ReturnType<typeof createAuthHarness>>;

export async function createAuthHarness() {
  const testDb: TestDatabase = await createTestDatabase();
  const outbox = createPendingOutbox();
  const background: Promise<unknown>[] = [];
  const auth = createAuth({
    db: testDb.db,
    email: outbox.sender,
    config: { secret: TEST_SECRET, baseURL: BASE_URL },
    runInBackground: (task) => background.push(task),
  });
  const handle = createAuthRouteHandler(() => auth.handler, { error: () => {} });
  const readSessionUser = createSessionUserReader(() => (headers) => auth.api.getSession({ headers }));
  return { db: testDb.db, close: testDb.close, auth, handle, outbox: outbox.sent, background, readSessionUser };
}

type RequestOptions = { cookie?: string; origin?: string };

function requestHeaders({ cookie, origin = BASE_URL }: RequestOptions): Record<string, string> {
  return { "content-type": "application/json", origin, ...(cookie ? { cookie } : {}) };
}

export function postAuth(harness: AuthHarness, path: string, body: unknown, options: RequestOptions = {}) {
  const init = { method: "POST", headers: requestHeaders(options), body: JSON.stringify(body) };
  return harness.handle(new Request(`${BASE_URL}/api/auth${path}`, init));
}

export function getAuth(harness: AuthHarness, pathWithQuery: string, options: RequestOptions = {}) {
  return harness.handle(new Request(`${BASE_URL}/api/auth${pathWithQuery}`, { headers: requestHeaders(options) }));
}

/** The `name=value` pair of the session cookie set by the response, if any. */
export function sessionCookieOf(response: Response): string | undefined {
  const cookie = response.headers.getSetCookie().find((value) => value.startsWith("better-auth.session_token="));
  const pair = cookie?.split(";")[0];
  return pair && pair !== "better-auth.session_token=" ? pair : undefined;
}

export function lastEmailTo(harness: AuthHarness, to: string, kind: SentEmail["kind"]): SentEmail {
  const email = harness.outbox.filter((sent) => sent.to === to && sent.kind === kind).at(-1);
  if (!email) throw new Error(`no ${kind} e-mail sent to ${to}`);
  return email;
}

/** Path and query of a link, relative to the auth base path. */
export function authPathOf(url: string): string {
  const { pathname, search } = new URL(url);
  return pathname.replace("/api/auth", "") + search;
}

export async function signUp(harness: AuthHarness, name: string, email: string, password: string) {
  return postAuth(harness, "/sign-up/email", { name, email, password });
}

export async function createConfirmedAccount(harness: AuthHarness, name: string, email: string, password: string) {
  await signUp(harness, name, email, password);
  const verification = lastEmailTo(harness, email, "accountConfirmation");
  const response = await getAuth(harness, authPathOf(verification.url));
  if (!isSuccessfulVerification(response)) throw new Error(`verification failed with ${response.status}`);
}

/** The link carries a callbackURL: success redirects to it, failure appends `?error=<CODE>`. */
export function isSuccessfulVerification(response: Response): boolean {
  if (response.status === 200) return true;
  const location = response.headers.get("location") ?? "";
  return response.status === 302 && !location.includes("error=");
}

export async function signIn(harness: AuthHarness, email: string, password: string, options: RequestOptions = {}) {
  return postAuth(harness, "/sign-in/email", { email, password }, options);
}
