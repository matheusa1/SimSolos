import type { ReactNode } from "react";
import { PropertiesUnavailable } from "./properties-unavailable";

type PropertiesPageBodyProps = { available: boolean; children?: ReactNode };

/** Shows the page content, or the unavailability notice when the session could not be checked. */
export function PropertiesPageBody({ available, children }: PropertiesPageBodyProps) {
  if (!available) return <PropertiesUnavailable />;
  return <>{children}</>;
}
