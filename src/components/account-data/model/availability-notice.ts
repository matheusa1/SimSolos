import type { Availability } from "./source-switch";

export type AvailabilityNotice = { kind: Exclude<Availability, "ready">; text: string };

type AvailabilityTexts = Record<AvailabilityNotice["kind"], string>;

/** What to say while the data of the active source is loading or could not be loaded (CA23). */
export function availabilityNoticeOf(availability: Availability, texts: AvailabilityTexts): AvailabilityNotice | null {
  return availability === "ready" ? null : { kind: availability, text: texts[availability] };
}
