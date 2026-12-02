import type { NudgeDirection, Position } from "./plot-geometry-types";

const TILE_SIZE_PX = 256;
const NUDGE_PIXELS = 8;

// Degrees per screen pixel at a zoom (360 / (256 * 2^zoom)) times 8 pixels
export function nudgeStep(zoom: number): number {
  return (360 / (TILE_SIZE_PX * 2 ** zoom)) * NUDGE_PIXELS;
}

export function nudgePoint(point: Position, direction: NudgeDirection, step: number): Position {
  const [lng, lat] = point;
  if (direction === "up") return [lng, lat + step];
  if (direction === "down") return [lng, lat - step];
  if (direction === "left") return [lng - step, lat];
  return [lng + step, lat];
}
