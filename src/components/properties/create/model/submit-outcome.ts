import type { DrawState } from "@/components/properties/model/draw-state";
import { ptBR } from "@/i18n/pt-BR";
import type { AccountResult } from "@/server/account";
import type { CreatePropertyResult } from "@/server/properties/properties-repository";
import { fieldMessages, type FieldMessages } from "./error-messages";
import type { FormValues } from "./form-values";
import { buildPayload, type PropertyPayload } from "./payload";
import { preValidate } from "./pre-validation";

const { errors, sessionEnded } = ptBR.properties.form;

export type SubmitOutcome =
  | { status: "created"; id: string }
  | { status: "invalid"; messages: FieldMessages }
  | { status: "failed" | "needsSignIn"; message: string };

type Send = (payload: PropertyPayload) => Promise<AccountResult<CreatePropertyResult>>;

function outcomeOf(result: AccountResult<CreatePropertyResult>): SubmitOutcome {
  if (!result.ok) {
    if (result.reason === "unauthenticated") return { status: "needsSignIn", message: sessionEnded };
    if (result.reason === "invalid") return { status: "invalid", messages: { form: errors["input.invalid"] } };
    return { status: "failed", message: errors.saveFailed };
  }
  if (result.data.status === "created") return { status: "created", id: result.data.property.id };
  return { status: "invalid", messages: fieldMessages(result.data.fieldErrors) };
}

/** Validates locally, then sends; a request that rejects counts as unavailable (CA17). */
export async function submitProperty(values: FormValues, draw: DrawState, send: Send): Promise<SubmitOutcome> {
  const local = preValidate(values, draw);
  if (Object.keys(local).length > 0) return { status: "invalid", messages: fieldMessages(local) };
  try {
    return outcomeOf(await send(buildPayload(values, draw)));
  } catch {
    return { status: "failed", message: errors.saveFailed };
  }
}
