import type { NudgeDirection, Position } from "./plot-geometry-types";

const NUDGE_PIXELS = 8;

/** The slice of the MapLibre map a nudge needs: conversion between lng/lat and screen pixels. */
export type MapProjection = {
  project: (point: Position) => { x: number; y: number };
  unproject: (point: [number, number]) => { lng: number; lat: number };
};

const OFFSETS: Record<NudgeDirection, [number, number]> = {
  up: [0, -NUDGE_PIXELS],
  down: [0, NUDGE_PIXELS],
  left: [-NUDGE_PIXELS, 0],
  right: [NUDGE_PIXELS, 0],
};

/** Moves a point by a fixed distance on screen, so the step is the same at any zoom and latitude. */
export function nudgePoint(point: Position, direction: NudgeDirection, projection: MapProjection): Position {
  const { x, y } = projection.project(point);
  const [dx, dy] = OFFSETS[direction];
  const { lng, lat } = projection.unproject([x + dx, y + dy]);
  return [lng, lat];
}
