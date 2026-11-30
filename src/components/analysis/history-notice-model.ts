import type { SessionSnapshot } from "@/components/auth/model/session-snapshot";
import type { HistoryStatus } from "@/server/analysis/record-interpretation";

/** `unknown`: the session could not be read, so the visitor may well have an account (CA23). */
export type NoticeAudience = "pending" | "visitor" | "registered" | "unknown";

export type HistoryNoticeKind = "saved" | "failed" | "account";

export function readAudience({ data, error, isPending }: SessionSnapshot): NoticeAudience {
  if (isPending) return "pending";
  if (data) return data.user.isAnonymous ? "visitor" : "registered";
  return error ? "unknown" : "visitor";
}

/** An absent session is reported as pending on every refetch: the resolved audience stays. */
export function nextAudience(previous: NoticeAudience, session: SessionSnapshot): NoticeAudience {
  return session.isPending ? previous : readAudience(session);
}

const FAILED_NOTICE: Record<NoticeAudience, HistoryNoticeKind | null> = {
  pending: null,
  visitor: "account",
  registered: "failed",
  unknown: "failed",
};

/**
 * Which notice goes with the shown result (CA02, CA12): a visitor never sees the failure warning.
 * None while submitting, so that an identical notice is new content, and announced, afterwards.
 */
export function historyNoticeFor(
  status: HistoryStatus | null,
  audience: NoticeAudience,
  isSubmitting = false,
): HistoryNoticeKind | null {
  if (isSubmitting || status === null) return null;
  if (status === "saved") return "saved";
  if (status === "skipped") return "account";
  return FAILED_NOTICE[audience];
}
