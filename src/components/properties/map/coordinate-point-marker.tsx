import type { MapPoint } from "@/components/map/map-point";
import { MapMarker, MarkerContent, MarkerLabel } from "@/components/ui/map";
import { ptBR } from "@/i18n/pt-BR";

/** The point typed in the coordinates form, labelled with its name and coordinates (CA13). */
export function CoordinatePointMarker({ point }: { point: MapPoint | null }) {
  if (!point) return null;
  return (
    <MapMarker longitude={point.x} latitude={point.y}>
      <MarkerContent>
        <span aria-hidden="true" className="block size-4 rounded-full border-2 border-background bg-primary shadow-lg" />
        <MarkerLabel className="w-max max-w-48 rounded-md border whitespace-normal bg-background px-2 py-1 text-center text-xs shadow-md">
          <span className="block font-medium wrap-anywhere">{point.name}</span>
          <span className="block text-muted-foreground">
            {ptBR.common.map.pointCoordinates}: {point.x}, {point.y}
          </span>
        </MarkerLabel>
      </MarkerContent>
    </MapMarker>
  );
}
