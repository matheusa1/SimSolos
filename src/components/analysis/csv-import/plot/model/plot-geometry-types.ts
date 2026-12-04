import type { Position } from "@/components/properties/model/geo-types";

export type { Position };

export type NudgeDirection = "up" | "down" | "left" | "right";

export type PlacementOutcome = { ok: true; point: Position } | { ok: false; reason: "outside" };
