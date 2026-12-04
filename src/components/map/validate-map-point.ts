import type { MapPoint } from "./map-point";

export type MapPointField = "name" | "x" | "y";
export type MapPointFieldError = "required" | "invalid";

export type MapPointValidationResult =
  | { ok: true; point: MapPoint }
  | { ok: false; errors: Partial<Record<MapPointField, MapPointFieldError>> };

export function parseCoordinate(value: string): number | null {
  const normalized = value.trim().replace(",", ".");
  if (!normalized || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)) return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

export function validateMapPoint(
  name: string,
  longitude: string,
  latitude: string,
): MapPointValidationResult {
  const errors: Partial<Record<MapPointField, MapPointFieldError>> = {};
  const trimmedName = name.trim();
  const x = parseCoordinate(longitude);
  const y = parseCoordinate(latitude);

  if (!trimmedName) errors.name = "required";
  if (!longitude.trim()) errors.x = "required";
  else if (x === null || x < -180 || x > 180) errors.x = "invalid";
  if (!latitude.trim()) errors.y = "required";
  else if (y === null || y < -90 || y > 90) errors.y = "invalid";

  if (Object.keys(errors).length > 0 || x === null || y === null) {
    return { ok: false, errors };
  }

  return { ok: true, point: { x, y, name: trimmedName } };
}
