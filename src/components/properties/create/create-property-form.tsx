"use client";

import { outcomeMessages } from "./model/outcome-view";
import type { Origin } from "./model/destination";
import { FormActions } from "./form-actions";
import { ImportReturn, SaveFailure } from "./form-feedback";
import { PolygonField } from "./polygon-field";
import { TextFields } from "./text-fields";
import { useCreatePropertyForm } from "./use-create-property";

type CreatePropertyFormProps = {
  origin?: Origin;
  /** Takes over after a save, with no navigation; the form stays locked, so the host must close it. */
  onCreated?: (id: string) => void;
  /** Replaces the "Cancel" link with a button, disabled while saving. */
  onCancel?: () => void;
  /** Tells the host when a save starts or ends, so it can keep itself open meanwhile. */
  onPendingChange?: (isPending: boolean) => void;
};

/** Create-property form: fields and map side by side from md, stacked below (CA05, CA06). */
export function CreatePropertyForm({ origin, onCreated, onCancel, onPendingChange }: CreatePropertyFormProps) {
  const form = useCreatePropertyForm(origin, onCreated, onPendingChange);
  const messages = outcomeMessages(form.outcome);
  if (form.outcome?.status === "created" && form.destination.kind === "message") {
    return <ImportReturn destination={form.destination} />;
  }
  return (
    <form noValidate onSubmit={form.handleSubmit} className="flex flex-col gap-6">
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] md:items-start">
        <div className="flex flex-col gap-4">
          <TextFields values={form.values} messages={messages} disabled={form.isPending} onChange={form.setValue} />
        </div>
        <PolygonField value={form.draw} onChange={form.changeDraw} error={messages.polygon} disabled={form.isPending} />
      </div>
      <SaveFailure outcome={form.outcome} />
      <FormActions isPending={form.isPending} onCancel={onCancel} />
    </form>
  );
}
