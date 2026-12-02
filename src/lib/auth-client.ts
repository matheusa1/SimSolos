import { anonymousClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

/** Browser client of `/api/auth` (same origin). */
export const authClient = createAuthClient({
  plugins: [anonymousClient()],
});
