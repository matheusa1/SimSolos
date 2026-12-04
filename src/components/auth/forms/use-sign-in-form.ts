"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { AFTER_AUTH_ROUTE } from "@/lib/auth-routes";
import { anonymousBootstrap } from "../session/anonymous-bootstrap-instance";
import { signInHoldingBootstrap } from "../model/session-handover";
import { submitSignIn, type SignInValues } from "../model/sign-in";
import { useAuthForm } from "./use-auth-form";

const EMPTY: SignInValues = { email: "", password: "" };

/** The topbar follows the client session; the refresh drops pages cached before signing in. */
export function useSignInForm() {
  const router = useRouter();
  return useAuthForm(EMPTY, async (values: SignInValues) => {
    const outcome = await signInHoldingBootstrap(anonymousBootstrap, () => submitSignIn(authClient, values));
    if (outcome.status === "signedIn") {
      router.replace(AFTER_AUTH_ROUTE);
      router.refresh();
    }
    return outcome;
  });
}

export type SignInFormState = ReturnType<typeof useSignInForm>;
