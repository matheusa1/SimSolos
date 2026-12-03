import type { ColorScale } from "@/interpolation/color-scale";
import { buildLegend, type LegendItem } from "./model/legend-items";

function LegendRow({ item }: { item: LegendItem }) {
  return (
    <li className="flex flex-wrap items-center gap-x-2 text-sm break-words">
      <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0">
        <rect width="16" height="16" rx="3" fill={item.color} stroke="currentColor" strokeOpacity="0.3" />
      </svg>
      <span className="font-medium">{item.label}</span>
      <span className="text-muted-foreground">{item.range}</span>
    </li>
  );
}

/** Color legend of the element: its name, unit and the range of each class (text, not only color). */
export function Legend({ scale }: { scale: ColorScale }) {
  const legend = buildLegend(scale);
  return (
    <section aria-labelledby="interpolation-legend-title" className="flex flex-col gap-2 rounded-lg border bg-card p-3">
      <h3 id="interpolation-legend-title" className="text-sm font-semibold break-words">
        {legend.title}
      </h3>
      <p className="text-xs text-muted-foreground">{legend.unit}</p>
      <ul className="flex flex-col gap-1">
        {legend.items.map((item) => (
          <LegendRow key={item.label} item={item} />
        ))}
      </ul>
    </section>
  );
}
