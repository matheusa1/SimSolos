import type { LabeledValue } from "./references-view-model";

export function LabeledValueList({ items }: { items: readonly LabeledValue[] }) {
  return (
    <dl className="flex flex-col divide-y divide-border">
      {items.map((item) => (
        <div key={item.label} className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
          <dt className="text-muted-foreground">{item.label}</dt>
          <dd className="font-medium tabular-nums">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
