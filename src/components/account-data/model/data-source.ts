/** The part of `authClient.useSession()` that decides where templates and customized bounds live. */
export type SourceSession = {
  data: { user: { id: string; emailVerified?: boolean | null; isAnonymous?: boolean | null } } | null;
  error: unknown;
  isPending: boolean;
};

/**
 * - `pending`: the session was never resolved on this page; nothing may be read or interpreted yet.
 * - `browser`: no session, an anonymous one, or an account not confirmed yet (the server treats it
 *   as a guest). `confirmed: false` when the session could not be read: the visitor is most likely
 *   anonymous, but an interpretation must not be saved as if its customizations were right (CA23).
 * - `account`: a confirmed, non-anonymous user; only the account data is used (CA19, CA20).
 */
export type DataSource =
  | { kind: "pending" }
  | { kind: "browser"; confirmed: boolean }
  | { kind: "account"; userId: string };

export const INITIAL_DATA_SOURCE: DataSource = { kind: "pending" };

function readDataSource(previous: DataSource, { data, error }: SourceSession): DataSource {
  if (data) {
    const { id, emailVerified, isAnonymous } = data.user;
    return isAnonymous || !emailVerified ? { kind: "browser", confirmed: true } : { kind: "account", userId: id };
  }
  if (!error) return { kind: "browser", confirmed: true };
  // An account whose session can no longer be read keeps its data: it is the only sign we have.
  return previous.kind === "account" ? previous : { kind: "browser", confirmed: false };
}

function isSameSource(a: DataSource, b: DataSource): boolean {
  if (a.kind === "account" && b.kind === "account") return a.userId === b.userId;
  if (a.kind === "browser" && b.kind === "browser") return a.confirmed === b.confirmed;
  return a.kind === b.kind;
}

/**
 * The library reports pending again on every refetch: the resolved source stays meanwhile.
 * Returns `previous` itself when nothing changed.
 */
export function nextDataSource(previous: DataSource, session: SourceSession): DataSource {
  if (session.isPending) return previous;
  const next = readDataSource(previous, session);
  return isSameSource(previous, next) ? previous : next;
}
