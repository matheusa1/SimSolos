import { getDb } from "@/server/db/client";
import { sendAccountConfirmationEmail, sendPasswordResetEmail } from "@/server/email";
import { runAfterResponse } from "./background";
import { readAuthConfig } from "./config";
import { createAuth, type Auth } from "./create-auth";

/** Kept on `globalThis` so `next dev` hot reloads reuse the same instance. */
const cache = globalThis as typeof globalThis & { simsoloAuth?: Auth };

/**
 * Returns the shared auth instance, created on first use. Importing this module never connects
 * nor reads the environment, so the build works without any variable set.
 */
export function getAuth(): Auth {
  if (cache.simsoloAuth) return cache.simsoloAuth;
  const config = readAuthConfig(process.env);
  cache.simsoloAuth = createAuth({
    db: getDb(),
    email: { sendAccountConfirmationEmail, sendPasswordResetEmail },
    config,
    runInBackground: runAfterResponse,
  });
  return cache.simsoloAuth;
}
