import { ptBR } from "@/i18n/pt-BR";
import { PROPERTIES_ROUTES } from "@/lib/properties-routes";

export type Origin = "import";

export type Destination =
  | { kind: "navigate"; href: string }
  | { kind: "message"; message: string; href: string }
  | { kind: "callback" };

/** Reads the `from` search parameter; only a single "import" counts (CA15). */
export function parseOrigin(raw: string | string[] | undefined): Origin | undefined {
  return raw === "import" ? "import" : undefined;
}

/**
 * After saving: hand over to the host when it handles completion (CA09); otherwise back to the list,
 * or the return message when the user came from the CSV import (CA06, CA15).
 */
export function postCreateDestination(origin: Origin | undefined, hasCompletionHandler = false): Destination {
  if (hasCompletionHandler) return { kind: "callback" };
  const href = PROPERTIES_ROUTES.list;
  if (origin === "import") return { kind: "message", message: ptBR.properties.form.returnFromImport, href };
  return { kind: "navigate", href };
}
