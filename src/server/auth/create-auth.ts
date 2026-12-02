import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { anonymous } from "better-auth/plugins";
import type { Database } from "@/server/db/database";
import * as schema from "@/server/db/schema";
import type { EmailSender } from "@/server/email/sender";
import { createAccountOptions } from "./account-options";
import { createLogOptions, type AuthLogSink } from "./auth-logger";
import type { AuthConfig } from "./config";
import type { BackgroundRunner } from "./email-callbacks";
import { signUpNameGuard } from "./sign-up-name";

export type AuthDependencies = {
  db: Database;
  email: EmailSender;
  config: AuthConfig;
  runInBackground: BackgroundRunner;
  /** Receives only sanitized lines; defaults to the console. */
  logSink?: AuthLogSink;
};

/** Rate limiting and origin/CSRF checks are the library defaults (rate limiting is on in production). */
export function createAuth({ db, email, config, runInBackground, logSink = console }: AuthDependencies) {
  return betterAuth({
    secret: config.secret,
    baseURL: config.baseURL,
    database: drizzleAdapter(db, { provider: "pg", schema, transaction: true }),
    ...createAccountOptions(email, runInBackground),
    hooks: { before: signUpNameGuard },
    ...createLogOptions(logSink),
    advanced: {
      backgroundTasks: { handler: runInBackground },
      // Production default, pinned because the library turns origin/CSRF checks off under NODE_ENV=test.
      disableOriginCheck: false,
    },
    // nextCookies must stay last: it forwards the cookies set by every other plugin.
    plugins: [anonymous(), nextCookies()],
  });
}

export type Auth = ReturnType<typeof createAuth>;
