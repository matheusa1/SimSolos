import { availabilityNoticeOf, type AvailabilityNotice } from "@/components/account-data/model/availability-notice";
import { mutationFeedback, type MutationOutcome } from "@/components/account-data/model/mutation-outcome";
import { allowsChanges, type Availability } from "@/components/account-data/model/source-switch";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";

const { accountData } = ptBR;

const NOTICE_TEXTS = {
  loading: accountData.templatesLoading,
  unavailable: accountData.templatesUnavailable,
  unverified: accountData.sessionUnverified,
};

/** The list is hidden while it would wrongly read as "no template"; this browser's is shown when unverified (CA23). */
export function savedSectionState(availability: Availability): { showsList: boolean; notice: AvailabilityNotice | null } {
  return { showsList: allowsChanges(availability), notice: availabilityNoticeOf(availability, NOTICE_TEXTS) };
}

export type RemovalUpdate = { announcement: string; focusTitle: boolean };

/**
 * What a removal announces and whether focus goes to the section title: when the item is gone
 * (removed, or no longer in the account and dropped by the reload) its button no longer exists.
 * Null for a repeated click.
 */
export function removalUpdate(outcome: MutationOutcome, name: string): RemovalUpdate | null {
  const feedback = mutationFeedback(outcome);
  if (feedback.kind === "ignored") return null;
  if (feedback.kind === "done") return { announcement: fillTemplate(ptBR.csvImport.columns.savedMappings.removed, { name }), focusTitle: true };
  if (feedback.reason === "busy") return null;
  return { announcement: accountData.removeFailures[feedback.reason], focusTitle: feedback.reason === "notFound" };
}
