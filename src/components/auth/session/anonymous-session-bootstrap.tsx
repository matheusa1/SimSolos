"use client";

import { useCallback, useEffect } from "react";
import { usePathname } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { anonymousBootstrap } from "./anonymous-bootstrap-instance";

/** Creates the silent anonymous session of a visitor without one (CA01). Renders nothing. */
export function AnonymousSessionBootstrap() {
  const session = authClient.useSession();
  const pathname = usePathname();
  const sync = useCallback(() => anonymousBootstrap.sync(session, pathname), [session, pathname]);
  useEffect(() => sync(), [sync]);
  return null;
}
