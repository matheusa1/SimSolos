import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import type { AttributeKey } from "@/reference-data";
import { attributeLabel, texts } from "./labels";

/** `saved`: the result a saved analysis was reopened with, from its own bounds; `current`: a new interpretation. */
export type ResultOrigin = "saved" | "current";

export type CustomizedRulesNoticeView = { text: string; linkText: string };

/**
 * Notice listing the attributes classified with customized bounds; null with the defaults. The
 * references screen shows the bounds in effect now, so a reopened result says it used the saved ones.
 */
export function customizedRulesNotice(attributes: readonly AttributeKey[], origin: ResultOrigin): CustomizedRulesNoticeView | null {
  if (attributes.length === 0) return null;
  const classification = texts.classification;
  const params = { attributes: attributes.map(attributeLabel).join(", ") };
  const saved = ptBR.reopen.customizedRules;
  if (origin === "saved") return { text: fillTemplate(saved.text, params), linkText: saved.link };
  return { text: fillTemplate(classification.customized, params), linkText: classification.customizedLink };
}
