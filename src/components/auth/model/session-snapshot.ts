/** The part of `authClient.useSession()` the account UI decides on. */
export type SessionSnapshot = {
  data: { user: { id: string; name: string; isAnonymous?: boolean | null } } | null;
  error: unknown;
  isPending: boolean;
  isRefetching: boolean;
};
