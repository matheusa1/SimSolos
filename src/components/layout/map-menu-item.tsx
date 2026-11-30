"use client";

import dynamic from "next/dynamic";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ptBR } from "@/i18n/pt-BR";
import type { MapPoint } from "@/components/map/map-point";
import { validateMapPoint, type MapPointField } from "@/components/map/validate-map-point";

const MapPointMap = dynamic(
  () => import("@/components/map/map-point-map").then((module) => module.MapPointMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-64 items-center justify-center rounded-lg border bg-muted text-sm text-muted-foreground">
        {ptBR.common.map.loading}
      </div>
    ),
  },
);

type FieldErrors = Partial<Record<MapPointField, string>>;

export function MapMenuItem() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [longitude, setLongitude] = useState("");
  const [latitude, setLatitude] = useState("");
  const [point, setPoint] = useState<MapPoint | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const t = ptBR.common.map;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = validateMapPoint(name, longitude, latitude);
    if (!result.ok) {
      const messages: FieldErrors = {};
      for (const [field, error] of Object.entries(result.errors) as [MapPointField, "required" | "invalid"][]) {
        if (field === "name") messages.name = t.nameRequired;
        else if (field === "x") messages.x = error === "required" ? t.longitudeRequired : t.longitudeInvalid;
        else messages.y = error === "required" ? t.latitudeRequired : t.latitudeInvalid;
      }
      setErrors(messages);
      return;
    }

    setErrors({});
    setPoint(result.point);
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="text-sm font-medium text-muted-foreground hover:text-foreground"
        onClick={() => setOpen(true)}
      >
        {ptBR.common.nav.map}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-none flex-col gap-4 overflow-y-auto p-4 sm:h-[min(92dvh,56rem)] sm:w-[min(96vw,80rem)] sm:max-w-none sm:gap-5 sm:p-6">
          <DialogHeader className="pr-8">
            <DialogTitle>{t.title}</DialogTitle>
            <DialogDescription>{t.description}</DialogDescription>
          </DialogHeader>

          <form
            className="grid shrink-0 gap-3 lg:grid-cols-[minmax(12rem,1.4fr)_minmax(10rem,1fr)_minmax(10rem,1fr)_auto] lg:items-end"
            onSubmit={handleSubmit}
            noValidate
          >
            <Field
              id="map-point-name"
              label={t.name}
              value={name}
              onChange={setName}
              error={errors.name}
              placeholder={t.namePlaceholder}
              autoComplete="off"
            />
            <Field
              id="map-point-longitude"
              label={t.longitude}
              value={longitude}
              onChange={setLongitude}
              error={errors.x}
              inputMode="decimal"
              placeholder={t.longitudePlaceholder}
              ariaHint={t.coordinateHint}
            />
            <Field
              id="map-point-latitude"
              label={t.latitude}
              value={latitude}
              onChange={setLatitude}
              error={errors.y}
              inputMode="decimal"
              placeholder={t.latitudePlaceholder}
              ariaHint={t.coordinateHint}
            />
            <Button type="submit" className="w-full lg:w-auto">{t.showPoint}</Button>
          </form>

          <div className="h-[min(58dvh,42rem)] min-h-72 w-full shrink-0 sm:h-[min(62dvh,44rem)]">
            <MapPointMap point={point} />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

interface FieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  placeholder?: string;
  inputMode?: "decimal";
  autoComplete?: string;
  ariaHint?: string;
}

function Field({
  id,
  label,
  value,
  onChange,
  error,
  placeholder,
  inputMode,
  autoComplete,
  ariaHint,
}: FieldProps) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      <Input
        id={id}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
        placeholder={placeholder}
        inputMode={inputMode}
        autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        aria-describedby={[ariaHint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined}
      />
      {ariaHint ? <p id={hintId} className="text-xs text-muted-foreground">{ariaHint}</p> : null}
      {error ? <p id={errorId} className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}
