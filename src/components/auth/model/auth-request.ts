import { ptBR } from "@/i18n/pt-BR";
import { AUTH_ERROR_CODES } from "@/lib/auth-rules";
import type { AuthRequestError, AuthResponse } from "./auth-client-port";
import type { FieldErrors } from "./validation";

const texts = ptBR.auth.failures;

const NO_RESPONSE_STATUS = 0;
const TOO_MANY_REQUESTS_STATUS = 429;
const UNAVAILABLE_STATUS = 503;

export type Failed = { status: "failed"; message: string };

export type Invalid<Field extends string> = { status: "invalid"; fieldErrors: FieldErrors<Field> };

/** Runs a client call; null means success. */
export async function sendAuthRequest(request: () => AuthResponse): Promise<AuthRequestError | null> {
  try {
    return (await request()).error;
  } catch {
    return { status: NO_RESPONSE_STATUS };
  }
}

function failureMessage({ status, code }: AuthRequestError): string {
  if (status === NO_RESPONSE_STATUS) return texts.network;
  if (status === UNAVAILABLE_STATUS || code === AUTH_ERROR_CODES.serviceUnavailable) return texts.unavailable;
  if (status === TOO_MANY_REQUESTS_STATUS) return texts.rateLimited;
  return texts.unknown;
}

/** Friendly outcome that never carries the server's own message. */
export function failureOf(error: AuthRequestError): Failed {
  return { status: "failed", message: failureMessage(error) };
}

export function invalid<Field extends string>(fieldErrors: FieldErrors<Field>): Invalid<Field> {
  return { status: "invalid", fieldErrors };
}

/** Server refusals that belong to a form field, keyed by error code. */
export type FieldRefusals<Field extends string> = Readonly<Record<string, FieldErrors<Field>>>;

export function refusalOrFailure<Field extends string>(
  error: AuthRequestError,
  refusals: FieldRefusals<Field>,
): Invalid<Field> | Failed {
  const fieldErrors = error.code === undefined ? undefined : refusals[error.code];
  return fieldErrors ? invalid(fieldErrors) : failureOf(error);
}
