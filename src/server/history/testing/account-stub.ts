import type { SessionUserResult } from "@/server/auth/session-user";
import { AccountError, assertExpectedUser, createAccountRunner } from "@/server/account/with-account";
import type { Database } from "@/server/db/database";

/** Mutable session and database behind the stubbed `@/server/account`. Test-only. */
export const accountState: { db: Database | null; session: SessionUserResult } = {
  db: null,
  session: { status: "guest" },
};

export function signIn(userId: string): void {
  accountState.session = { status: "registered", user: { id: userId, name: "Test", email: `${userId}@x.local` } };
}

/** Replacement for `@/server/account` (`vi.mock`) that reads `accountState`. Test-only. */
export const accountModuleStub = {
  AccountError,
  assertExpectedUser,
  withAccount: createAccountRunner({
    getSessionUser: async () => accountState.session,
    getDb: () => {
      if (!accountState.db) throw new Error("test database not set");
      return accountState.db;
    },
    logger: { error: () => undefined },
  }),
};
