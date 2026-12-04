"use client";

import { useId, useRef } from "react";
import type { MapRef } from "@/components/ui/map";
import { drawControlsState } from "../model/draw-controls-state";
import type { DrawState } from "../model/draw-state";
import { DrawControls } from "./draw-controls";
import { DrawInstructions } from "./draw-instructions";
import { DrawMapCanvas } from "./draw-map-canvas";
import { DrawSummaryStatus } from "./draw-summary-status";
import { useDrawActions } from "./use-draw-actions";

export interface PolygonDrawMapProps {
  value: DrawState;
  onChange: (next: DrawState) => void;
  disabled?: boolean;
}

/** Controlled polygon editor: DrawState from the parent is the single source of truth (CA05, CA18). */
export function PolygonDrawMap({ value, onChange, disabled = false }: PolygonDrawMapProps) {
  const mapRef = useRef<MapRef>(null);
  const instructionsId = useId();
  const actions = useDrawActions(value, onChange, mapRef);
  const controls = drawControlsState(value, disabled);

  return (
    <div className="grid gap-3">
      <DrawInstructions id={instructionsId} />
      <DrawMapCanvas
        mapRef={mapRef}
        state={value}
        describedBy={instructionsId}
        captureEnabled={controls.canAddVertex}
        onVertex={actions.addVertex}
      />
      <DrawControls controls={controls} actions={actions} />
      <DrawSummaryStatus state={value} />
    </div>
  );
}
