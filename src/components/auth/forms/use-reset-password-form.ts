"use client";

import { authClient } from "@/lib/auth-client";
import { submitResetPassword, type ResetPasswordValues } from "../model/reset-password";
import { useAuthForm } from "./use-auth-form";

const EMPTY: ResetPasswordValues = { password: "" };

/** A reset revokes every session on the server, so the client session is read again. */
export function useResetPasswordForm(token: string) {
  return useAuthForm(EMPTY, async (values: ResetPasswordValues) => {
    const outcome = await submitResetPassword(authClient, token, values);
    if (outcome.status === "done") authClient.$store.notify("$sessionSignal");
    return outcome;
  });
}
