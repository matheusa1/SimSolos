"use client";

import { PropertyLinkSection } from "./property-link-section";
import { usePropertyLink } from "./use-property-link";
import type { SamplesView } from "./use-samples-view";

/** The sampling's link on the analysis screen: same choice as the wizard, none for visitors (CA13). */
export function SamplesPropertyLink({ samples }: { samples: SamplesView }) {
  const { link, headingRef, triggerRef } = usePropertyLink({ linked: samples.linkedProperty, onChange: samples.changeLink });
  if (!link.authenticated) return null;
  return <PropertyLinkSection link={link} headingRef={headingRef} headingLevel={3} triggerRef={triggerRef} />;
}
