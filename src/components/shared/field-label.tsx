import { Label } from "@/components/ui/label";
import { CalculatedMark } from "./calculated-mark";
import { RequiredMarker } from "./field-messages";

type FieldLabelProps = { id: string; label: string; required?: boolean; calculated?: boolean };

/** Label row of a field: the text, the required marker and the optional "calculado" badge. */
export function FieldLabel({ id, label, required, calculated }: FieldLabelProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <Label htmlFor={id} className="gap-1">
        {label}
        <RequiredMarker required={required} />
      </Label>
      <CalculatedMark id={id} calculated={calculated} />
    </div>
  );
}
