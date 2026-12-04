"use client";

import type { Sample } from "../model/sample-types";
import { ElementSelector } from "./element-selector";
import { InterpolationMap } from "./interpolation-map";
import { Legend } from "./legend";
import type { InterpolationState } from "./model/interpolation-state";
import type { Position } from "../plot/model/plot-geometry-types";

type ContentProps = {
  ring: Position[];
  propertyName: string;
  samples: Sample[];
  elements: string[];
  element: string;
  interpolation: InterpolationState;
  warning: string | null;
  onChoose: (element: string) => void;
};

function LegendSlot({ interpolation }: { interpolation: InterpolationState }) {
  if (!interpolation.scale) return null;
  return <Legend scale={interpolation.scale} />;
}

/** Always mounted, so a warning that appears or changes is announced; empty text announces nothing. */
function Warning({ message }: { message: string | null }) {
  return (
    <p role="status" className="min-w-0 text-sm font-medium break-words empty:hidden">
      {message}
    </p>
  );
}

/** Selector, map (one instance, whatever the element), legend and warning. */
export function InterpolationContent({ propertyName, samples, ring, elements, element, interpolation, warning, onChoose }: ContentProps) {
  return (
    <>
      <ElementSelector elements={elements} element={element} onChange={onChoose} />
      <InterpolationMap ring={ring} propertyName={propertyName} samples={samples} element={element} state={interpolation} />
      <Warning message={warning} />
      <LegendSlot interpolation={interpolation} />
    </>
  );
}
