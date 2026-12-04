"use client";

import type { Position } from "../model/geo-types";
import { useTerraDrawClicks } from "./use-terra-draw-clicks";

interface VertexCaptureProps {
  enabled: boolean;
  onVertex: (vertex: Position) => void;
}

/** Map child that turns clicks/taps into vertices through terra-draw. */
export function VertexCapture({ enabled, onVertex }: VertexCaptureProps) {
  useTerraDrawClicks(onVertex, enabled);
  return null;
}
