import { ptBR } from "@/i18n/pt-BR";
import type { AccountFailure } from "@/server/account/with-account";
import type { ImportData } from "./importable-items";
import type { ImportedCounts } from "./run-import";

const texts = ptBR.accountImport;

type Noun = { one: string; many: string };

const counted = (count: number, noun: Noun): string | null => (count === 0 ? null : `${count} ${count === 1 ? noun.one : noun.many}`);

const describeCounts = ({ templates, rules }: ImportedCounts): string =>
  [counted(templates, texts.templates), counted(rules, texts.rules)].filter((part) => part !== null).join(texts.join);

const countsOf = ({ templates, overrides }: ImportData): ImportedCounts => ({
  templates: templates.length,
  rules: Object.keys(overrides).length,
});

export const offerSummary = (offer: ImportData): string => texts.summary(describeCounts(countsOf(offer)));

/**
 * What was copied. Fewer than offered usually means the account already had the rest, which it
 * kept; after a failed attempt that is unknown (it may have copied them), so nothing is claimed.
 */
export function importedMessage(offer: ImportData, added: ImportedCounts, afterFailure = false): string {
  const offered = countsOf(offer);
  const complete = added.templates >= offered.templates && added.rules >= offered.rules;
  if (!complete && afterFailure) return texts.importedAfterFailure;
  if (added.templates + added.rules === 0) return texts.nothingCopied;
  const copied = texts.imported(describeCounts(added));
  return complete ? copied : `${copied} ${texts.accountVersionKept}`;
}

export const importFailureMessage = (reason: AccountFailure): string =>
  reason === "unauthenticated" ? texts.failures.unauthenticated : texts.failures.generic;
