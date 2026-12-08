import { MarkerLabel } from "@/components/ui/map";

/**
 * Name of a map point, always visible over the basemap and the interpolated surface. Hidden from
 * assistive tech: the marker already carries the name in its own label.
 */
export function PointLabel({ name }: { name: string }) {
  return (
    <MarkerLabel className="pointer-events-none">
      <span aria-hidden="true" className="block max-w-24 truncate sm:max-w-32 rounded-md border border-foreground/40 bg-background px-2 py-1 text-xs font-semibold shadow-md">
        {name}
      </span>
    </MarkerLabel>
  );
}
