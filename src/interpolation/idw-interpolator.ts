import bbox from "@turf/bbox";
import centroid from "@turf/centroid";
import distance from "@turf/distance";
import { featureCollection, point } from "@turf/helpers";
import interpolate from "@turf/interpolate";
import type { Feature, FeatureCollection, Point, Polygon } from "geojson";
import { clipToProperty } from "./clip";
import { gridCellSizeKm } from "./grid-size";
import {
  MIN_SAMPLES,
  type Element,
  type InterpolationResult,
  type Interpolator,
  type PropertyPolygon,
  type SamplePoint,
  type SurfaceCell,
} from "./types";

type ValuedSample = { lng: number; lat: number; value: number };
type Surface = InterpolationResult["surface"];

const emptySurface = (): Surface => featureCollection<Polygon, { value: number }>([]);

function valuedSamples(samples: readonly SamplePoint[], element: Element): ValuedSample[] {
  return samples.flatMap(({ lng, lat, values }) => {
    const value = values[element];
    return typeof value === "number" && Number.isFinite(value) ? [{ lng, lat, value }] : [];
  });
}

/** IDW estimate with weight 1/d^power; a point on a sample takes that sample's value. */
function idw(samples: readonly ValuedSample[], at: Feature<Point>, power: number): number {
  let weighted = 0;
  let total = 0;
  for (const s of samples) {
    const d = distance(at, point([s.lng, s.lat]), { units: "kilometers" });
    if (d === 0) return s.value;
    const w = 1 / Math.pow(d, power);
    weighted += w * s.value;
    total += w;
  }
  return weighted / total;
}

function buildGrid(property: PropertyPolygon, samples: readonly ValuedSample[], element: Element, weight: number) {
  const points = featureCollection(samples.map((s) => point([s.lng, s.lat], { [element]: s.value })));
  return interpolate(points, gridCellSizeKm(property), {
    gridType: "square",
    property: element,
    units: "kilometers",
    weight,
    bbox: bbox(property),
  }) as FeatureCollection<Polygon, Record<string, number>>;
}

/** Renames the element property to `value`; turf yields NaN on exact coincidence, so recompute those cells. */
function toValueCells(
  grid: FeatureCollection<Polygon, Record<string, number>>,
  samples: readonly ValuedSample[],
  element: Element,
  weight: number,
): SurfaceCell[] {
  return grid.features.map((cell) => {
    const raw = cell.properties[element];
    const value = typeof raw === "number" && Number.isFinite(raw) ? raw : idw(samples, centroid(cell), weight);
    return { ...cell, properties: { value } };
  });
}

const isConstant = (samples: readonly ValuedSample[]) => samples.every((s) => s.value === samples[0]?.value);

export function createIdwInterpolator({ weight = 2 }: { weight?: number } = {}): Interpolator {
  return {
    interpolate(property, samples, element) {
      const used = valuedSamples(samples, element);
      if (used.length < MIN_SAMPLES) {
        return { surface: emptySurface(), used: used.length, issue: "tooFewSamples", constant: false };
      }
      const cells = toValueCells(buildGrid(property, used, element, weight), used, element, weight);
      const surface = clipToProperty(featureCollection(cells), property);
      const issue = surface.features.length === 0 ? "noCells" : null;
      return { surface, used: used.length, issue, constant: isConstant(used) };
    },
    estimate(samples, element, at) {
      const used = valuedSamples(samples, element);
      return used.length < MIN_SAMPLES ? null : idw(used, at, weight);
    },
  };
}

export const idwInterpolator: Interpolator = createIdwInterpolator();
