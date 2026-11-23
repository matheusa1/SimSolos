/** Transient notice first, then the live model text; without a sampling (model text null) only the notice. */
export function composeAnnouncement(notice: string, modelText: string | null): string {
  if (modelText === null) return notice;
  return notice ? `${notice}. ${modelText}` : modelText;
}
