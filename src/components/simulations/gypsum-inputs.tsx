"use client";

import { ptBR } from "@/i18n/pt-BR";
import { ChoiceField, fieldGridClassName, InputField, type SimulationInputsProps } from "./simulation-input-fields";
import { gypsumFormView, gypsumMethodOptions } from "./simulation-form-model";

const { common, simulations } = ptBR;
const labels = simulations.fields;
const units = common.units;

type GypsumFieldsProps = SimulationInputsProps & { isCec: boolean };

function GypsumClayField({ isCec, ...props }: GypsumFieldsProps) {
  if (isCec) return null;
  return <InputField {...props} name="clayPercent" label={labels.clayPercent} unit={units.percent} />;
}

/** Mg and K only matter to the CTCe method, where Ca and Al also become mandatory. */
function GypsumCecFields({ isCec, ...props }: GypsumFieldsProps) {
  if (!isCec) return null;
  return (
    <>
      <InputField {...props} name="subsoilMagnesium" label={labels.subsoilMagnesium} unit={units["cmolc/dm3"]} />
      <InputField {...props} name="subsoilPotassium" label={labels.subsoilPotassium} unit={units["cmolc/dm3"]} />
    </>
  );
}

function GypsumSubsoilFields({ hint, ...props }: GypsumFieldsProps & { hint: string }) {
  const hintId = `${props.kind}-subsoil-hint`;
  const calcium = { ...props, name: "subsoilCalcium", label: labels.subsoilCalcium, required: props.isCec };
  const aluminum = { ...props, name: "subsoilAluminum", label: labels.subsoilAluminum, required: props.isCec };

  return (
    <fieldset aria-describedby={hintId} className="flex flex-col gap-3 rounded-lg border border-border p-3">
      <legend className="px-1 text-sm font-medium">{labels.subsoilTitle}</legend>
      <p id={hintId} className="text-xs text-muted-foreground">
        {hint}
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <InputField {...calcium} unit={units["cmolc/dm3"]} />
        <GypsumCecFields {...props} />
        <InputField {...aluminum} unit={units["cmolc/dm3"]} />
        <InputField {...props} name="subsoilAluminumSaturation" label={labels.subsoilAluminumSaturation} unit={units.percent} required={false} />
      </div>
    </fieldset>
  );
}

export function GypsumInputs(props: SimulationInputsProps) {
  const { isCec, methodHint, subsoilHint } = gypsumFormView(props.values);

  return (
    <div className="flex flex-col gap-4">
      <div className={fieldGridClassName}>
        <ChoiceField {...props} name="method" label={labels.gypsumMethod} options={gypsumMethodOptions()} hint={methodHint} />
        <GypsumClayField {...props} isCec={isCec} />
      </div>
      <GypsumSubsoilFields {...props} isCec={isCec} hint={subsoilHint} />
    </div>
  );
}
