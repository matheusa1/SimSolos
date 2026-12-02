"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { signOutAndLeave } from "../model/session-handover";
import { submitSignOut } from "../model/sign-out";
import { anonymousBootstrap } from "./anonymous-bootstrap-instance";

const AFTER_SIGN_OUT = "/";

/** A client navigation would keep account data in memory and in the router cache (CA08). */
function leaveWithFullLoad() {
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign(AFTER_SIGN_OUT);
}

export function useSignOut() {
  const [isPending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const signOut = async () => {
    if (isPending) return;
    setPending(true);
    setError(undefined);
    const outcome = await signOutAndLeave(anonymousBootstrap, () => submitSignOut(authClient), leaveWithFullLoad);
    if (outcome.status === "signedOut") return;
    setError(outcome.message);
    setPending(false);
  };
  return { signOut, isPending, error };
}
