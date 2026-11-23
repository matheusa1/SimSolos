"use client";

import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ptBR } from "@/i18n/pt-BR";
import { FieldError, FieldHint, RequiredMarker, fieldMessageIds } from "./field-messages";

export type SelectOption = { value: string; label: string };

export type SelectFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  name?: string;
  error?: string[];
  hint?: string;
  required?: boolean;
  placeholder?: string;
  disabled?: boolean;
};

export function SelectField({ id, label, value, onChange, options, name, error, hint, required, placeholder, disabled }: SelectFieldProps) {
  const { hintId, errorId, hasError, describedBy } = fieldMessageIds(id, hint, error);
  const labelId = `${id}-label`;
  const handleValueChange = (next: string | null) => onChange(next ?? "");
  const placeholderText = placeholder ?? ptBR.common.selectPlaceholder;

  return (
    <div className="flex flex-col gap-1.5">
      <Label id={labelId} htmlFor={id} className="gap-1">
        {label}
        <RequiredMarker required={required} />
      </Label>
      <Select
        name={name}
        value={value}
        onValueChange={handleValueChange}
        items={options}
        required={required}
        disabled={disabled}
      >
        <SelectTrigger
          id={id}
          className="h-10 w-full md:h-8"
          aria-labelledby={labelId}
          aria-invalid={hasError || undefined}
          aria-describedby={describedBy}
        >
          <SelectValue placeholder={placeholderText} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value} title={option.label}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldHint id={hintId} hint={hint} />
      <FieldError id={errorId} error={error} />
    </div>
  );
}
