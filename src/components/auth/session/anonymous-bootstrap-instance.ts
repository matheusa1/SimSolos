import { authClient } from "@/lib/auth-client";
import { createAnonymousBootstrap } from "../model/anonymous-bootstrap";

/** One per page load, so remounts and strict mode never repeat the sign-in. */
export const anonymousBootstrap = createAnonymousBootstrap(() => authClient.signIn.anonymous());
