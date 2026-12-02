import { ptBR } from "@/i18n/pt-BR";
import type { PropertyFieldErrors } from "@/server/properties/property-input";

const { errors } = ptBR.properties.form;

export type MessageTarget = "name" | "municipality" | "notes" | "polygon" | "form";
export type FieldMessages = Partial<Record<MessageTarget, string>>;

const FIELDS: readonly string[] = ["name", "municipality", "notes", "polygon"];

function messageOf(code: string): string {
  return (errors as Record<string, string>)[code] ?? errors.unknown;
}

/** One message per field (its first error); the root error and unknown fields go to "form". */
export function fieldMessages(fieldErrors: PropertyFieldErrors): FieldMessages {
  const messages: FieldMessages = {};
  for (const [key, codes] of Object.entries(fieldErrors)) {
    const first = codes?.[0];
    if (!first) continue;
    messages[FIELDS.includes(key) ? (key as MessageTarget) : "form"] = messageOf(first);
  }
  return messages;
}
