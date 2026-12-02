/** [longitude, latitude] in degrees. */
export type Position = [number, number];

/** GeoJSON polygon with a single closed ring (first position equals the last). */
export type GeoJsonPolygon = { type: "Polygon"; coordinates: Position[][] };
