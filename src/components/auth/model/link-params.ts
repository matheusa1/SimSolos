import { ptBR } from "@/i18n/pt-BR";
import { AUTH_ERROR_CODES } from "@/lib/auth-rules";

const texts = ptBR.auth.invalidLink;

/** Shape of the `searchParams` of a Next.js page. */
export type LinkParams = Readonly<Record<string, string | string[] | undefined>>;

type InvalidLink = { status: "invalidLink"; message: string };

export type ConfirmationLink = InvalidLink | { status: "confirmed" };

export type ResetLink = InvalidLink | { status: "ready"; token: string };

function firstValue(params: LinkParams, name: string): string | undefined {
  const value = params[name];
  return Array.isArray(value) ? value[0] : value;
}

/** The confirmation callback only carries `?error=<CODE>` when it fails. */
export function readConfirmationLink(params: LinkParams): ConfirmationLink {
  const error = firstValue(params, "error");
  if (error === undefined) return { status: "confirmed" };
  const expired = error === AUTH_ERROR_CODES.tokenExpired;
  return { status: "invalidLink", message: expired ? texts.confirmationExpired : texts.confirmation };
}

export function readResetLink(params: LinkParams): ResetLink {
  const token = firstValue(params, "token");
  if (firstValue(params, "error") !== undefined || !token) {
    return { status: "invalidLink", message: texts.passwordReset };
  }
  return { status: "ready", token };
}
