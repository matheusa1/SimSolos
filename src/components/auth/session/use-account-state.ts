"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { INITIAL_ACCOUNT_STATE, nextAccountState } from "../model/account-state";

/** Who is connected, read in the browser only: the server never reads it for the layout (CA23). */
export function useAccountState() {
  const session = authClient.useSession();
  const [lastState, setLastState] = useState(INITIAL_ACCOUNT_STATE);
  const state = nextAccountState(lastState, session);
  // Adjusting state during render is how React derives it from the previous one.
  if (state !== lastState) setLastState(state);
  return state;
}
