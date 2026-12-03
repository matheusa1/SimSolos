import { getPropertyGeometryAction } from "@/server/properties/actions";
import type { GeometryLoader } from "./model/plot-ring";

/** The only place the client binds the Server Action; the model receives it injected. */
export const loadPropertyGeometry: GeometryLoader = (propertyId) => getPropertyGeometryAction(propertyId);
